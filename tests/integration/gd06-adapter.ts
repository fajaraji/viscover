import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fetchApprovedFact, hashFact } from '../../src/backend/gd06/confluence.ts';
import type { FactPage, FactRow } from '../../src/domain/facts.ts';

const fixture = (name: string) => readFileSync(new URL('../fixtures/' + name, import.meta.url), 'utf8');
const origin = 'https://viscover.atlassian.net';
const today = '2026-12-17';
const baseRequest = {
  productKey: 'RX42',
  market: 'ID',
  topic: 'Wide fit',
  pageId: '12345',
  publicUrl: 'https://shop.example/runner-x',
};
const xml = fixture('confluence-product-facts.xml');
const page = (overrides: Partial<FactPage> = {}): FactPage => ({
  id: '12345',
  version: 3,
  status: 'current',
  storage: xml,
  ...overrides,
});

// All 8 checked-in Confluence XML fixtures via fetchApprovedFact (A05, A07, A09, CE-1)
const parserErrors: Record<string, RegExp> = {
  'PARSER-02': /terms/,
  'PARSER-04': /one table/,
  'PARSER-05': /declarations/,
  'PARSER-07': /Product facts/,
  'PARSER-08': /validUntil/,
};
for (const tc of JSON.parse(fixture('confluence-cases.json')) as { id: string; fixture: string }[]) {
  const storage = fixture(tc.fixture);
  const res = await fetchApprovedFact(baseRequest, async id => page({ id, storage }), {
    trustedOrigin: origin,
    expectedVersion: 3,
    asOf: today,
  });
  assert.equal(res.access, 'ALLOWED', tc.id);
  if (parserErrors[tc.id]) {
    assert.equal(res.factResult.status, 'VERIFY_FACT', tc.id);
    assert.match(res.factResult.reason, parserErrors[tc.id], tc.id);
    assert.equal(res.approvedRow, undefined, tc.id);
    assert.equal(res.factHash, undefined, tc.id);
  } else if (tc.id === 'PARSER-06') {
    assert.equal(res.factResult.status, 'CONFLICT', tc.id);
    assert.equal(res.approvedRow, undefined, tc.id);
    assert.equal(res.factHash, undefined, tc.id);
  } else {
    assert.equal(res.factResult.status, 'VALID', tc.id);
    assert.ok(res.approvedRow, tc.id);
    assert.equal(res.sourceVersion, '3', tc.id);
    assert.equal(res.factHash, hashFact(res.approvedRow, 3), tc.id);
    if (tc.id === 'PARSER-03') assert.equal(res.approvedRow.statement, 'Wide & roomy.');
  }
}

// hashFact determinism and sensitivity
const sampleRow: FactRow = {
  productKey: 'RX42',
  market: 'ID',
  topic: 'Wide fit',
  status: 'PUBLIC_OK',
  validUntil: '2027-12-31',
  statement: 'Runner X has a Wide option in EU 42 in Indonesia at IDR 799,000.',
  terms: ['wide', 'extra wide', 'lebar'],
};
const h1 = hashFact(sampleRow, 3);
assert.equal(h1, hashFact({ ...sampleRow }, 3));
assert.notEqual(h1, hashFact(sampleRow, 4));
assert.notEqual(h1, hashFact({ ...sampleRow, statement: 'Changed.' }, 3));
assert.notEqual(h1, hashFact({ ...sampleRow, status: 'DRAFT' }, 3));
assert.notEqual(h1, hashFact({ ...sampleRow, validUntil: '2027-12-30' }, 3));
assert.notEqual(h1, hashFact({ ...sampleRow, terms: ['wide'] }, 3));

// Trusted same-site URL extraction
const seenIds: string[] = [];
for (const url of [
  `${origin}/wiki/spaces/GEO/pages/12345/Product+facts`,
  `${origin}/wiki/pages/viewpage.action?pageId=12345`,
]) {
  const res = await fetchApprovedFact({ ...baseRequest, pageId: url }, async id => {
    seenIds.push(id);
    return page({ id });
  }, { trustedOrigin: origin, asOf: today });
  assert.equal(res.access, 'ALLOWED');
  assert.equal(res.factResult.status, 'VALID');
}
assert.deepEqual(seenIds, ['12345', '12345']);

// Untrusted origin / missing / URL without trustedOrigin must NOT invoke readPage
let invoked = 0;
const spyRead = async () => { invoked++; return page(); };
for (const bad of [
  { ...baseRequest, pageId: undefined },
  { ...baseRequest, pageId: '' },
  { ...baseRequest, pageId: 'https://evil.example/wiki/spaces/GEO/pages/12345' },
  { ...baseRequest, pageId: `${origin}.evil.example/wiki/spaces/GEO/pages/12345` },
  { ...baseRequest, pageId: 'https://user:pass@viscover.atlassian.net/wiki/spaces/GEO/pages/12345' },
  { ...baseRequest, pageId: 'not-a-page-id' },
]) {
  const res = await fetchApprovedFact(bad, spyRead, { trustedOrigin: origin, asOf: today });
  assert.deepEqual(res, { access: 'DENIED' });
}
const noOriginUrl = await fetchApprovedFact(
  { ...baseRequest, pageId: `${origin}/wiki/spaces/GEO/pages/12345` },
  spyRead,
  { asOf: today },
);
assert.deepEqual(noOriginUrl, { access: 'DENIED' });
assert.equal(invoked, 0);

// Noncurrent status and version drift
const archived = await fetchApprovedFact(baseRequest, async () => page({ status: 'archived' }), { asOf: today });
assert.equal(archived.access, 'ALLOWED');
assert.equal(archived.factResult.status, 'VERIFY_FACT');
assert.equal(archived.approvedRow, undefined);

const drifted = await fetchApprovedFact(baseRequest, async () => page({ version: 4 }), { expectedVersion: 3, asOf: today });
assert.equal(drifted.access, 'ALLOWED');
assert.equal(drifted.factResult.status, 'VERIFY_FACT');
assert.equal(drifted.approvedRow, undefined);

// Draft warning alongside active PUBLIC_OK row
const draftXml = xml.replace(
  '</tbody>',
  '<tr><td>RX42</td><td>ID</td><td>Wide fit</td><td>DRAFT</td><td>2027-12-31</td><td>Draft wording.</td><td>wide</td></tr></tbody>',
);
const withDraft = await fetchApprovedFact(baseRequest, async () => page({ storage: draftXml }), { asOf: today });
assert.equal(withDraft.access, 'ALLOWED');
assert.equal(withDraft.factResult.status, 'VALID_WITH_DRAFT_WARNING');
assert.equal(withDraft.approvedRow?.statement, sampleRow.statement);
assert.equal(withDraft.factHash, hashFact(sampleRow, 3));

// Access revocation (null or throw) hides all prior evidence
const revokedNull = await fetchApprovedFact(baseRequest, async () => null, { asOf: today });
assert.deepEqual(revokedNull, { access: 'DENIED' });
assert.equal('approvedRow' in revokedNull, false);

const revokedThrow = await fetchApprovedFact(baseRequest, async () => {
  throw new Error('403 Forbidden: secret page content');
}, { asOf: today });
assert.deepEqual(revokedThrow, { access: 'DENIED' });
assert.equal(JSON.stringify(revokedThrow).includes('secret'), false);

// Forge consent-required error MUST escape so Forge prompts for OAuth consent
const consentErr = new Error('consent');
consentErr.name = 'NEEDS_AUTHENTICATION_ERR';
await assert.rejects(
  () => fetchApprovedFact(baseRequest, async () => { throw consentErr; }, { asOf: today }),
  (err: unknown) => err === consentErr,
);

console.log('GD-06 Confluence adapter checks passed (A05/A07/A09/CE-1): 8 fixtures, URL extraction, untrusted origin, drift, draft warning, conflict, revocation, consent passthrough.');
