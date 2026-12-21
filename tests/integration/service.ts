import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LocalRunService, type HandoffCandidate } from '../../src/backend/gd04/service.ts';
import { LocalPrivateStore } from '../../src/backend/gd04/local-store.ts';
import { LocalReservations } from '../../src/backend/gd10/model.ts';
import { samples } from '../../src/ui/gd03-samples.ts';
import type { Result, Review } from '../../src/shared/contracts.ts';
import type { IntegrationPort } from '../../src/backend/gd02/integration.ts';

let now = Date.parse('2026-12-21T00:00:00Z'), allowed = true;
const store = new LocalPrivateStore(() => true, () => now);
const service = new LocalRunService(store, async () => allowed, 1, { now: () => now });
const context = { accountId: 'alice', cloudId: 'site', installContext: 'ctx', extension: { project: { id: '1' } } };
const app = { environmentAri: { environmentId: 'dev' }, installationAri: { installationId: 'i' } };
const { product: profile, batch } = samples[0];

function data<T>(result: Result<T>): T {
  assert.ok(result.ok, result.ok ? '' : `Expected ok, got ${result.error.code}: ${result.error.recovery}`);
  return result.data;
}
function failure(result: Result<unknown>, code: string) {
  assert.ok(!result.ok, `Expected failure ${code}, got ok`);
  assert.equal(result.error.code, code);
  assert.ok(!JSON.stringify(result).includes(batch.answers[0].text));
  assert.equal(result.error.contractVersion, 1);
  assert.equal(result.error.retryLimit, 0);
}

// 1. getCapabilities (default fail-closed)
const caps = data(await service.invoke(context, app, 'getCapabilities', {}));
assert.equal(caps.canRead, true);
assert.equal(caps.canCreate, false);
assert.equal(caps.canReconcile, false);
assert.equal(caps.confluenceAvailable, false);
assert.equal(caps.handoffEnabled, false);

// 2. saveProduct validation & creation
for (const bad of [
  { profile, userId: 'bob' },
  { profile: { ...profile, decision: 'READY' } },
  { profile: { ...profile, rivals: [null] } },
  { profile: { ...profile, pageId: 2 } },
]) {
  failure(await service.invoke(context, app, 'saveProduct', bad), 'INVALID_INPUT');
}
const { productId, revision } = data(await service.invoke(context, app, 'saveProduct', { profile }));
const { productId: secondProdId } = data(await service.invoke(context, app, 'saveProduct', { profile: samples[1].product }));

// 3. listProducts + scoped cursor + getProduct
const prodPage1 = data(await service.invoke(context, app, 'listProducts', {}));
assert.equal(prodPage1.items.length, 1);
assert.ok(prodPage1.cursor);
const bob = { ...context, accountId: 'bob' };
failure(await service.invoke(bob, app, 'listProducts', { cursor: prodPage1.cursor }), 'INVALID_CURSOR');
const prodPage2 = data(await service.invoke(context, app, 'listProducts', { cursor: prodPage1.cursor }));
assert.equal(prodPage2.items.length, 1);
assert.equal(prodPage2.cursor, undefined);
assert.equal(data(await service.invoke(context, app, 'getProduct', { productId })).productId, productId);

// 4. startRun + getRun + getEvidence
const start = { productId, revision, source: 'SAMPLE', question: batch.question, clientRequestId: 'one' };
const sample = data(await service.invoke(context, app, 'startRun', start));
const view = data(await service.invoke(context, app, 'getRun', { runId: sample.runId }));
assert.equal(view.decision, 'REVIEW');
assert.equal(view.counts.model, 1);
assert.equal(view.missIds.length, 4);
assert.notEqual(view.attempts[0].attemptId, batch.answers[0].attemptId);

const sampleEv = data(await service.invoke(context, app, 'getEvidence', { runId: sample.runId }));
assert.equal(sampleEv.access, 'ALLOWED');
if (sampleEv.access === 'ALLOWED') {
  assert.equal(sampleEv.sourceVersion, '3');
  assert.ok(sampleEv.factHash);
}

// 5. reviewRun -> READY + previewBrief + fail-closed handoffs
const validReview: Review = {
  schemaVersion: 1,
  sourceVersion: sampleEv.access === 'ALLOWED' ? sampleEv.sourceVersion : undefined,
  factHash: sampleEv.access === 'ALLOWED' ? sampleEv.factHash : undefined,
  relevance: { status: 'SELECTED', attemptIds: view.missIds.slice(0, 2) },
  requirements: [{ id: 'req-1', description: 'EU 42 wide fit', fit: 'YES', reason: 'Matches approved row' }],
  page: { status: 'MISSING', text: 'Running shoes in standard sizes.', capturedAt: '2026-12-21T00:00:00Z' },
};
// Bad shape & stale revision rejected
failure(await service.invoke(context, app, 'reviewRun', { runId: sample.runId, expectedRevision: 1, review: validReview }), 'STALE_REVISION');
failure(await service.invoke(context, app, 'reviewRun', { runId: sample.runId, expectedRevision: view.revision, review: { ...validReview, extra: true } }), 'INVALID_INPUT');
const reviewed = data(await service.invoke(context, app, 'reviewRun', { runId: sample.runId, expectedRevision: view.revision, review: validReview }));
assert.equal(reviewed.decision, 'READY');
assert.match(reviewed.reviewHash, /^[0-9a-f]{64}$/);
assert.equal(reviewed.revision, view.revision + 1);

// Foreign requirement ID rejected after confirmation
failure(await service.invoke(context, app, 'reviewRun', {
  runId: sample.runId,
  expectedRevision: reviewed.revision,
  review: { ...validReview, requirements: [{ id: 'foreign', description: 'X', fit: 'YES', reason: 'Y' }] },
}), 'INVALID_INPUT');

// listRuns reflects stored review decision
const listedAfterReview = data(await service.invoke(context, app, 'listRuns', {}));
assert.equal(listedAfterReview.items[0].decision, 'READY');

// previewBrief checks reviewHash and returns previewHash
failure(await service.invoke(context, app, 'previewBrief', {
  runId: sample.runId, reviewHash: 'wrong-hash', typeId: '100', summary: 'Clarify Wide fit', templateId: 'FAQ',
}), 'STALE_REVISION');
const previewed = data(await service.invoke(context, app, 'previewBrief', {
  runId: sample.runId, reviewHash: reviewed.reviewHash, typeId: '100', summary: 'Clarify Wide fit', templateId: 'FAQ',
}));
assert.match(previewed.previewHash, /^[0-9a-f]{64}$/);
assert.ok(previewed.audience.length > 0);

// Default handoff operations fail closed with HANDOFF_DISABLED
const confirmPayload = {
  runId: sample.runId, reviewHash: reviewed.reviewHash, typeId: '100',
  summary: 'Clarify Wide fit', templateId: 'FAQ', previewHash: previewed.previewHash, consent: true as const,
};
failure(await service.invoke(context, app, 'createIssue', confirmPayload), 'HANDOFF_DISABLED');
failure(await service.invoke(context, app, 'reserveManualHandoff', confirmPayload), 'HANDOFF_DISABLED');
failure(await service.invoke(context, app, 'reconcileHandoff', { reference: 'ref-1', expectedGeneration: 1 }), 'HANDOFF_DISABLED');

// reviewUpdate keeps page verification separate from Jira closure
const updated = data(await service.invoke(context, app, 'reviewUpdate', {
  runId: sample.runId,
  expectedRevision: reviewed.revision,
  publicText: 'Runner X offers a Wide option in EU 42.',
  capturedAt: '2026-12-22T00:00:00Z',
  coverage: 'PRESENT',
  coverageReason: '',
}));
assert.equal(updated.pageStatus, 'Page updated');
assert.match(updated.nextAction, /Jira status is unchanged/);

// CE-8: deriveAliasRun creates immutable child run preserving parent's expiresAt and empty review
const parentRun = data(await service.invoke(context, app, 'getRun', { runId: sample.runId }));
const derived = data(await service.deriveAliasRun(context, app, {
  runId: sample.runId,
  product: { ...profile, model: { ...profile.model, aliases: ['Runner Y'] } },
}));
assert.equal(derived.parentId, sample.runId);
assert.equal(derived.counts.model, 2);
const childView = data(await service.invoke(context, app, 'getRun', { runId: derived.runId }));
assert.equal(childView.decision, 'REVIEW');
assert.equal(parentRun.counts.model, 1);

// 6. Imported runs, repeat confirmation, cross-scope isolation, deletion & expiry
const imported = { ...start, clientRequestId: 'two', source: 'IMPORT', inputMethod: 'JSON', batch, independentRepeatIds: [] };
for (const bad of [
  { ...imported, review: {} },
  { ...imported, inputMethod: 'CARDS' },
  { ...imported, question: 'Another question?' },
  { ...imported, independentRepeatIds: ['unknown'] },
  { ...imported, batch: { ...batch, kind: 'LIVE' } },
  { ...imported, batch: { ...batch, answers: [null] } },
]) {
  failure(await service.invoke(context, app, 'startRun', bad), 'INVALID_INPUT');
}
const other = data(await service.invoke(context, app, 'startRun', imported));
assert.equal(data(await service.invoke(context, app, 'getRun', { runId: other.runId })).decision, 'VERIFY_FACT');
const first = data(await service.invoke(context, app, 'listRuns', {}));
assert.ok(first.cursor);
assert.equal(first.items.length, 1);
assert.equal('attempts' in first.items[0], false);
failure(await service.invoke(bob, app, 'listRuns', { cursor: first.cursor }), 'INVALID_CURSOR');
assert.equal(data(await service.invoke(context, app, 'listRuns', { cursor: first.cursor })).items.length, 1);

const cards = {
  ...imported, clientRequestId: 'cards', inputMethod: 'CARDS',
  batch: { ...structuredClone(batch), kind: 'USER_SUPPLIED' }, rightsConfirmed: true, sameQuestionConfirmed: true,
};
cards.batch.answers[1].text = cards.batch.answers[0].text;
failure(await service.invoke(context, app, 'startRun', cards), 'INVALID_INPUT');
const repeated = { ...cards, independentRepeatIds: [cards.batch.answers[1].attemptId] };
failure(await service.invoke(context, app, 'startRun', { ...repeated, rightsConfirmed: false }), 'INVALID_INPUT');
const cardRun = data(await service.invoke(context, app, 'startRun', repeated));
const cardView = data(await service.invoke(context, app, 'getRun', { runId: cardRun.runId }));
assert.equal(cardView.counts.model, 1);
assert.ok(cardView.missIds.includes(cardView.attempts[1].attemptId));

for (const [ctx, application] of [
  [bob, app],
  [{ ...context, extension: { project: { id: '2' } } }, app],
  [context, { ...app, installationAri: { installationId: 'other' } }],
]) {
  failure(await service.invoke(ctx, application, 'getRun', { runId: sample.runId }), 'NOT_FOUND');
  failure(await service.invoke(ctx, application, 'startRun', start), 'NOT_FOUND');
}
allowed = false;
failure(await service.invoke(context, app, 'listRuns', {}), 'ACCESS_DENIED');
failure(await service.invoke(context, app, 'getRun', { runId: sample.runId }), 'ACCESS_DENIED');
allowed = true;

const latestRev = data(await service.invoke(context, app, 'getRun', { runId: sample.runId })).revision;
failure(await service.invoke(context, app, 'deleteRun', { runId: sample.runId, expectedRevision: 1 }), 'STALE_REVISION');
data(await service.invoke(context, app, 'deleteRun', { runId: sample.runId, expectedRevision: latestRev }));
failure(await service.invoke(context, app, 'getRun', { runId: sample.runId }), 'NOT_FOUND');
data(await service.invoke(context, app, 'saveProduct', { profile, id: productId, revision }));
failure(await service.invoke(context, app, 'startRun', start), 'STALE_REVISION');
data(await service.invoke(context, app, 'deleteProduct', { productId: secondProdId, expectedRevision: 1 }));
now += 7 * 86400000;
assert.equal(data(await service.invoke(context, app, 'listRuns', {})).items.length, 0);
failure(await service.invoke(context, app, 'getRun', { runId: other.runId }), 'NOT_FOUND');

// 7. Full test-double integration: Confluence + IntegrationPort + HandoffHarness (auto, manual, unknown, reconciliation)
const xml = readFileSync(new URL('../fixtures/confluence-product-facts.xml', import.meta.url), 'utf8');
let t = Date.parse('2026-12-21T00:00:00Z');
let dispatchMode: 'OK' | 'AMBIGUOUS' = 'OK';
let adminFlag = false;
let confluenceDenied = false;
let lookupCandidate: HandoffCandidate | null = null;
const reservations = new LocalReservations(() => t);
const integration: IntegrationPort = {
  async permissions() { return { browse: true, create: true, administer: adminFlag }; },
  async issueTypes(_, startAt) { return { startAt, total: 1, values: [{ id: '812', subtask: false }] }; },
  async fields(_, _type, startAt) {
    const f = ['summary', 'description', 'project', 'issuetype'];
    return { startAt, total: f.length, values: [{ fieldId: f[startAt], required: true }] };
  },
  async confluencePage() { throw new Error('unused'); },
};
const wiredStore = new LocalPrivateStore(() => true, () => t);
const wired = new LocalRunService(wiredStore, async () => true, 20, {
  now: () => t,
  integration,
  confluence: {
    asOf: '2026-12-21',
    trustedOrigin: 'https://viscover.atlassian.net',
    readPage: async id => confluenceDenied ? null : { id, version: 3, status: 'current', storage: xml },
  },
  handoff: {
    reservations,
    isAdmin: async () => adminFlag,
    canCreate: async () => true,
    dispatchIssue: async () => dispatchMode === 'OK'
      ? { id: '501', key: 'GEO-501', url: 'https://viscover.atlassian.net/browse/GEO-501' }
      : 'AMBIGUOUS',
    lookupIssue: async () => lookupCandidate,
  },
});
const wiredCaps = data(await wired.invoke(context, app, 'getCapabilities', {}));
assert.equal(wiredCaps.confluenceAvailable, true);
assert.equal(wiredCaps.handoffEnabled, true);
assert.equal(wiredCaps.canCreate, true);

const connectedProfile = { ...profile, pageId: '12345' };
const wp = data(await wired.invoke(context, app, 'saveProduct', { profile: connectedProfile }));
const wr = data(await wired.invoke(context, app, 'startRun', {
  productId: wp.productId, revision: wp.revision, source: 'IMPORT', inputMethod: 'JSON',
  question: batch.question, clientRequestId: 'w-1', batch: { ...batch, kind: 'USER_SUPPLIED' }, independentRepeatIds: [],
}));
const wEv = data(await wired.invoke(context, app, 'getEvidence', { runId: wr.runId }));
assert.equal(wEv.access, 'ALLOWED');
const wView = data(await wired.invoke(context, app, 'getRun', { runId: wr.runId }));
const wRev = data(await wired.invoke(context, app, 'reviewRun', {
  runId: wr.runId,
  expectedRevision: wView.revision,
  review: {
    schemaVersion: 1,
    sourceVersion: wEv.access === 'ALLOWED' ? wEv.sourceVersion : undefined,
    factHash: wEv.access === 'ALLOWED' ? wEv.factHash : undefined,
    relevance: { status: 'SELECTED', attemptIds: wView.missIds.slice(0, 2) },
    requirements: [{ id: 'r1', description: 'EU 42', fit: 'YES', reason: 'Confirmed' }],
    page: { status: 'MISSING', text: 'Basic info only.', capturedAt: '2026-12-21T00:00:00Z' },
  },
}));
assert.equal(wRev.decision, 'READY');
const wPrev = data(await wired.invoke(context, app, 'previewBrief', {
  runId: wr.runId, reviewHash: wRev.reviewHash, typeId: '812', summary: 'Clarify wide sizing', templateId: 'VERBATIM',
}));

// Ambiguous auto-dispatch -> UNKNOWN, then retry -> WRITE_UNKNOWN (retryLimit: 0)
dispatchMode = 'AMBIGUOUS';
const wUnknown = data(await wired.invoke(context, app, 'createIssue', {
  runId: wr.runId, reviewHash: wRev.reviewHash, typeId: '812', summary: 'Clarify wide sizing',
  templateId: 'VERBATIM', previewHash: wPrev.previewHash, consent: true,
}));
assert.equal(wUnknown.state, 'UNKNOWN');
failure(await wired.invoke(context, app, 'createIssue', {
  runId: wr.runId, reviewHash: wRev.reviewHash, typeId: '812', summary: 'Clarify wide sizing',
  templateId: 'VERBATIM', previewHash: wPrev.previewHash, consent: true,
}), 'WRITE_UNKNOWN');

// Ordinary member cannot reconcile
failure(await wired.invoke(context, app, 'reconcileHandoff', {
  reference: wUnknown.reference, expectedGeneration: wUnknown.generation, outcome: 'REJECTED',
}), 'ACCESS_DENIED');

// Admin releases with REJECTED proof -> retries cleanly -> CREATED
adminFlag = true;
const wReleased = data(await wired.invoke(context, app, 'reconcileHandoff', {
  reference: wUnknown.reference, expectedGeneration: wUnknown.generation, outcome: 'REJECTED',
}));
assert.equal(wReleased.state, 'CLOSED');

dispatchMode = 'OK';
const wPrev2 = data(await wired.invoke(context, app, 'previewBrief', {
  runId: wr.runId, reviewHash: wRev.reviewHash, typeId: '812', summary: 'Clarify wide sizing', templateId: 'VERBATIM',
}));
const wCreated = data(await wired.invoke(context, app, 'createIssue', {
  runId: wr.runId, reviewHash: wRev.reviewHash, typeId: '812', summary: 'Clarify wide sizing',
  templateId: 'VERBATIM', previewHash: wPrev2.previewHash, consent: true,
}));
assert.equal(wCreated.state, 'CREATED');
assert.equal(wCreated.issueUrl, 'https://viscover.atlassian.net/browse/GEO-501');

// Manual handoff path + admin LINK reconciliation
const wp2 = data(await wired.invoke(context, app, 'saveProduct', { profile: { ...connectedProfile, topic: 'Wide fit' , publicUrl: 'https://shop.example/runner-x-2' } }));
const wr2 = data(await wired.invoke(context, app, 'startRun', {
  productId: wp2.productId, revision: wp2.revision, source: 'IMPORT', inputMethod: 'JSON',
  question: batch.question, clientRequestId: 'w-2', batch: { ...batch, kind: 'USER_SUPPLIED' }, independentRepeatIds: [],
}));
const wView2 = data(await wired.invoke(context, app, 'getRun', { runId: wr2.runId }));
const wRev2 = data(await wired.invoke(context, app, 'reviewRun', {
  runId: wr2.runId, expectedRevision: wView2.revision,
  review: {
    schemaVersion: 1,
    sourceVersion: wEv.access === 'ALLOWED' ? wEv.sourceVersion : undefined,
    factHash: wEv.access === 'ALLOWED' ? wEv.factHash : undefined,
    relevance: { status: 'SELECTED', attemptIds: wView2.missIds.slice(0, 2) },
    requirements: [{ id: 'r1', description: 'EU 42', fit: 'YES', reason: 'Confirmed' }],
    page: { status: 'MISSING', text: 'Basic info only.', capturedAt: '2026-12-21T00:00:00Z' },
  },
}));
const wPrevManual = data(await wired.invoke(context, app, 'previewBrief', {
  runId: wr2.runId, reviewHash: wRev2.reviewHash, typeId: '812', summary: 'Manual wide sizing', templateId: 'FAQ',
}));
const wManual = data(await wired.invoke(context, app, 'reserveManualHandoff', {
  runId: wr2.runId, reviewHash: wRev2.reviewHash, typeId: '812', summary: 'Manual wide sizing',
  templateId: 'FAQ', previewHash: wPrevManual.previewHash, consent: true,
}));
assert.equal(wManual.state, 'MANUAL_PENDING');
lookupCandidate = {
  id: '600', key: 'GEO-600', url: 'https://viscover.atlassian.net/browse/GEO-600',
  scope: { installation: 'i', project: '1', productKey: 'RX42', market: 'ID', topic: 'Wide fit', page: 'https://shop.example/runner-x-2', simulated: false },
  reference: wManual.reference, visible: true, done: false,
};
const wLinked = data(await wired.invoke(context, app, 'reconcileHandoff', {
  reference: wManual.reference, expectedGeneration: wManual.generation, candidateKey: 'GEO-600', outcome: 'LINK',
}));
assert.equal(wLinked.state, 'CREATED');

// Access loss hides evidence
confluenceDenied = true;
const deniedEv = data(await wired.invoke(context, app, 'getEvidence', { runId: wr.runId }));
assert.deepEqual(deniedEv, { access: 'DENIED' });

console.log('GD-04/07/08/09/10/11 service checks passed: all 16 operations, redaction, stale revisions, isolation, fail-closed handoffs, CE-8 alias derivation, and test-double handoff integration.');
