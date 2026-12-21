import assert from 'node:assert/strict';
import { LocalReservations, type Check } from '../../src/backend/gd10/model.ts';

let time = 100;
const ledger = new LocalReservations(() => time);
const base: Check = {
  installation: 'site', project: '1', productKey: 'RX42', market: 'ID', topic: 'width',
  page: 'https://example.test/x', simulated: false, user: 'a', run: 'r1', expiresAt: 1000,
  evidence: 'e1', review: 'v1', payload: 'exact fields', fieldsSupported: true, ready: true,
  browse: true, create: true, sourceAccess: true,
};
const admin = { ...base, admin: true, user: 'administrator' };
const preview = ledger.preview(base);
assert.throws(() => ledger.claim(preview, base, false));
for (const changed of [{ user: 'b' }, { run: 'r2' }, { sourceAccess: false }, { create: false },
  { ready: false }, { payload: 'edited' }, { evidence: 'e2' }, { review: 'v2' }, { fieldsSupported: false }]) {
  assert.throws(() => ledger.claim(preview, { ...base, ...changed }, true));
}

// Each session observes an unreserved scope before any session confirms.
const checks = Array.from({ length: 10 }, (_, i) => ({
  ...base, user: 'user-' + i, run: 'run-' + i, project: String(i % 2 + 1),
  fieldsSupported: i % 3 !== 0, page: base.page + '#' + i,
}));
const previews = checks.map(c => ledger.preview(c));
const races = await Promise.allSettled(checks.map(async (c, i) => {
  await Promise.resolve();
  return ledger.claim(previews[i], c, true);
}));
assert.equal(races.filter(r => r.status === 'fulfilled').length, 2);
const [manual, auto] = races;
assert.equal(manual.status, 'fulfilled');
assert.equal(auto.status, 'fulfilled');
assert.throws(() => ledger.claim(preview, base, true));
const exported = ledger.dispatch(manual.value, checks[0]);
assert.equal(exported.state, 'MANUAL_PENDING');
assert.throws(() => ledger.dispatch(manual.value, checks[0]));
assert.throws(() => ledger.release(admin, exported, 'REJECTED', true));
assert.equal(ledger.dispatch(auto.value, checks[1]).state, 'PENDING');
assert.throws(() => ledger.dispatch(auto.value, checks[1]));
assert.equal(ledger.simulatedPosts, 1);
const unknown = ledger.finish(auto.value, 'AMBIGUOUS');
assert.equal(unknown.state, 'UNKNOWN');
assert.throws(() => ledger.finish(auto.value, 'AMBIGUOUS'));
const second = { ...admin, project: '2' };
assert.throws(() => ledger.release(second, unknown, 'EMPTY_SEARCH', true));
assert.throws(() => ledger.release(second, unknown, 'REJECTED', false));
assert.throws(() => ledger.release(second, unknown, 'CANCELLED_BEFORE_DISPATCH', true));
assert.throws(() => ledger.preview({ ...checks[1], fieldsSupported: false }));
const candidate = { visible: true, scope: base, reference: exported.reference, key: 'TEST-1', id: '100' };
assert.throws(() => ledger.link({ ...admin, admin: false }, exported, candidate));
assert.throws(() => ledger.link(admin, exported, { ...candidate, visible: false }));
assert.throws(() => ledger.link(admin, exported, { ...candidate, reference: 'other' }));
assert.throws(() => ledger.link(admin, exported, { ...candidate, scope: second }));
const results = await Promise.allSettled([1, 2].map(async () => ledger.link(admin, exported, candidate)));
assert.equal(results.filter(r => r.status === 'fulfilled').length, 1);
const linked = results[0];
assert.equal(linked.status, 'fulfilled');
assert.throws(() => ledger.close(admin, linked.value, { ...candidate, done: false }));
ledger.close(admin, linked.value, { ...candidate, done: true });
assert.throws(() => ledger.preview(base));
assert.throws(() => ledger.preview({ ...base, evidence: 'e2' }));
const next = { ...base, evidence: 'e2', review: 'v2' };
const replacement = ledger.preview(next);
ledger.invalidate(base);
assert.throws(() => ledger.claim(replacement, next, true));

ledger.release(second, unknown, 'REJECTED', true);
assert.throws(() => ledger.claim(previews[1], checks[1], true));
const retry = ledger.claim(ledger.preview(second), second, true);
assert.throws(() => ledger.dispatch(retry, { ...second, sourceAccess: false }));
assert.throws(() => ledger.dispatch(retry, { ...second, evidence: 'new evidence' }));
assert.throws(() => ledger.dispatch(retry, { ...second, payload: 'new fields' }));
assert.throws(() => ledger.preview(second));
ledger.invalidate(second);
assert.throws(() => ledger.dispatch(retry, second));
ledger.release(second, retry, 'CANCELLED_BEFORE_DISPATCH', true);
assert.throws(() => ledger.dispatch(retry, second));
const stranded = ledger.claim(ledger.preview(second), second, true);
ledger.dispatch(stranded, second);
assert.throws(() => ledger.release(second, stranded, 'EMPTY_SEARCH', true));
const demo = { ...base, simulated: true };
const claim = ledger.claim(ledger.preview(demo), demo, true);
ledger.dispatch(claim, demo);
const success = ledger.finish(claim, { key: 'DEMO-1', id: '200' });
assert.equal(success.state, 'CREATED');
ledger.invalidate(demo);
assert.throws(() => ledger.preview(demo));
const expiring = ledger.preview(next);
time = 1000;
assert.throws(() => ledger.claim(expiring, next, true));
const lasting = { ...next, expiresAt: time + 60 * 86400000 };
const beforeCleanup = ledger.preview(lasting);
time += 31 * 86400000;
ledger.expireClosed();
assert.throws(() => ledger.claim(beforeCleanup, lasting, true));
assert.throws(() => ledger.preview({ ...second, expiresAt: time + 100 }));
const recovered = ledger.link(second, stranded, { ...candidate, scope: second, reference: stranded.reference });
assert.equal(recovered.state, 'CREATED');
assert.throws(() => ledger.finish(stranded, 'AMBIGUOUS'));
assert.throws(() => ledger.preview({ ...base, expiresAt: time + 100 }));
assert.throws(() => ledger.preview({ ...demo, expiresAt: time + 100 }));
console.log('GD-10 local state model passed. Ten simulated sessions across two projects, zero live writes.');
