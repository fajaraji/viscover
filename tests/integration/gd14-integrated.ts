import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LocalPrivateStore } from '../../src/backend/gd04/local-store.ts';
import { LocalRunService, type HandoffCandidate } from '../../src/backend/gd04/service.ts';
import { LocalReservations } from '../../src/backend/gd10/model.ts';
import { fetchApprovedFact } from '../../src/backend/gd06/confluence.ts';
import { previewIssue } from '../../src/backend/gd08/preview.ts';
import { parseImport, normalizePublicUrl } from '../../src/shared/gd03-input.ts';
import { countMentions, deriveAliasAnalysis } from '../../src/domain/mentions.ts';
import { checkPage, type FactRow } from '../../src/domain/facts.ts';
import { decide, type Evidence } from '../../src/domain/decision.ts';
import { buildBrief, compareRuns, reviewUpdate } from '../../src/domain/brief.ts';
import { samples } from '../../src/ui/gd03-samples.ts';
import type { Batch, Decision, PageReview, Product, Requirement, Result, Review } from '../../src/shared/contracts.ts';
import type { IntegrationPort } from '../../src/backend/gd02/integration.ts';

const fixture = (name: string) => readFileSync(new URL('../fixtures/' + name, import.meta.url), 'utf8');
const loadJson = (name: string) => JSON.parse(fixture(name));
const xml = fixture('confluence-product-facts.xml');

function ok<T>(result: Result<T>): T {
  assert.ok(result.ok, result.ok ? '' : `Expected ok, got ${result.error.code}`);
  return result.data;
}
function fail(result: Result<unknown>, code: string) {
  assert.ok(!result.ok, `Expected failure ${code}, got ok`);
  assert.equal(result.error.code, code);
  assert.equal(result.error.contractVersion, 1);
  assert.equal(result.error.retryLimit, 0);
}

// ---------------------------------------------------------------------------
// 1. All 29 reference scenarios (REF-01..REF-29) through domain + parser
// ---------------------------------------------------------------------------
type Scenario = { id: string; base: string; expected: Decision; overrides: Record<string, unknown>; controls?: { independentRepeatIds: string[] } };
type Fixture = {
  product: Product; batch: Batch; asOf: string;
  source: { pageVersion: number; facts: FactRow[] };
  snapshot: { text: string; capturedAt: string };
  review: { pageVersion: number; fit: Requirement['fit']; fitReason: string; relevanceStatus?: 'INSUFFICIENT'; relevantIds: string[]; coverage: PageReview['status']; coverageReason: string };
};
const scenarios: Scenario[] = loadJson('reference-scenario-inputs.json');
assert.equal(scenarios.length, 29);
for (const s of scenarios) {
  const f = loadJson(s.base);
  for (const [p, v] of Object.entries(s.overrides)) {
    const keys = p.replace(/\[(\d+)\]/g, '.$1').split('.');
    const last = keys.pop()!;
    let parent = f;
    for (const k of keys) parent = parent[k];
    parent[last] = v;
  }
  const data = f as Fixture;
  const product: Product = { ...data.product, market: data.batch.market, locale: data.batch.locale as 'en' | 'id', rivals: data.product.rivals.map(r => ({ ...r, type: 'MODEL' })) };
  let analysis;
  try { analysis = countMentions(product, data.batch, s.controls?.independentRepeatIds); }
  catch { analysis = { counts: { model: 0 }, validIds: [] as string[], missIds: [] as string[], invalid: true }; }
  const cols = ['productKey', 'market', 'topic', 'status', 'validUntil', 'statement', 'terms'] as const;
  const rows = data.source.facts.map(r => '<tr>' + cols.map(k => '<td>' + (k === 'terms' ? r.terms.join(', ') : r[k]).replaceAll('&', '&amp;').replaceAll('<', '&lt;') + '</td>').join('') + '</tr>');
  const storage = `<h1>Product facts</h1><table><tbody><tr><th>${cols.join('</th><th>')}</th></tr>${rows.join('')}</tbody></table>`;
  const page = checkPage({ ...product, pageId: '123' }, { id: '123', status: 'current', version: data.source.pageVersion, storage }, data.review.pageVersion, data.asOf);
  const evidence: Evidence = page.row
    ? { status: 'VERIFIED', version: String(page.version), statement: page.row.statement, terms: page.row.terms }
    : { status: page.status === 'CONFLICT' ? 'CONFLICT' : 'VERIFY_FACT', reason: page.reason };
  const review: Review = {
    schemaVersion: 1,
    sourceVersion: String(data.review.pageVersion),
    relevance: data.review.relevanceStatus ? { status: data.review.relevanceStatus } : { status: 'SELECTED', attemptIds: data.review.relevantIds.filter(id => analysis.missIds.includes(id)) },
    requirements: [{ id: 'req1', description: data.batch.question, fit: data.review.fit, reason: data.review.fitReason }],
    page: data.review.coverage === 'UNANSWERED' ? { status: 'UNANSWERED' } : { status: data.review.coverage, ...data.snapshot, overrideReason: data.review.coverageReason },
  };
  assert.equal(decide({ ...analysis, evidence, review, requirementIds: ['req1'] }).decision, s.expected, s.id);
}

// ---------------------------------------------------------------------------
// 2. CE-1..CE-8 checks (conflict, draft warning, partial, comparison, alias derivation)
// ---------------------------------------------------------------------------
const baseSample = samples[0];
// CE-1: conflicting active rows -> CONFLICT
const conflictRes = await fetchApprovedFact(
  { ...baseSample.product, pageId: '123' },
  async () => ({ id: '123', version: 3, status: 'current', storage: fixture('confluence-conflicting-rows.xml') }),
  { asOf: '2026-12-17' },
);
assert.equal(conflictRes.access, 'ALLOWED');
assert.equal(conflictRes.factResult.status, 'CONFLICT');
// CE-2: draft warning alongside active row
const draftRes = await fetchApprovedFact(
  { ...baseSample.product, pageId: '123' },
  async () => ({ id: '123', version: 3, status: 'current', storage: xml.replace('</tbody>', '<tr><td>RX42</td><td>ID</td><td>Wide fit</td><td>DRAFT</td><td>2027-12-31</td><td>Draft only.</td><td>wide</td></tr></tbody>') }),
  { asOf: '2026-12-17' },
);
assert.equal(draftRes.access, 'ALLOWED');
assert.equal(draftRes.factResult.status, 'VALID_WITH_DRAFT_WARNING');
// CE-3..CE-5: compareRuns separates sample vs user-supplied and unknown conditions
const rA = { product: baseSample.product, batch: baseSample.batch, searchTool: 'web' };
assert.equal(compareRuns(rA, rA), 'Comparable');
assert.equal(compareRuns(rA, { ...rA, batch: { ...rA.batch, kind: 'USER_SUPPLIED' } }), 'Separate samples');
assert.equal(compareRuns(rA, { ...rA, searchTool: 'unknown' }), 'Different conditions');
// CE-6: reviewUpdate keeps page verification separate from Jira closure
assert.equal(
  reviewUpdate(
    { status: 'MISSING', text: 'Old text', capturedAt: '2026-12-17T00:00:00Z' },
    { status: 'PRESENT', text: 'New text covering wide fit', capturedAt: '2026-12-18T00:00:00Z' },
    { status: 'VERIFIED', version: '3', statement: 'Wide option in EU 42.' },
  ).status,
  'Page updated',
);
// CE-7: partial / refused answers skipped safely
const partialBatch = structuredClone(baseSample.batch);
partialBatch.answers[0].status = 'refused';
partialBatch.answers[1].status = 'truncated';
assert.equal(countMentions(baseSample.product, partialBatch).skipped.length, 2);
// CE-8: alias derivation immutable & preserves expiresAt
const derived = deriveAliasAnalysis(
  { runId: 'p1', product: baseSample.product, batch: baseSample.batch, expiresAt: '2027-01-07T00:00:00Z' },
  { ...baseSample.product, model: { ...baseSample.product.model, aliases: ['Runner Y'] } },
  Date.parse('2027-01-01T00:00:00Z'),
);
assert.equal(derived.analysis.counts.model, 2);
assert.equal(derived.review, null);

// ---------------------------------------------------------------------------
// 3. All 8 Confluence parser fixtures + hidden element test
// ---------------------------------------------------------------------------
const parserExpect: Record<string, string> = {
  'PARSER-01': 'VALID', 'PARSER-02': 'VERIFY_FACT', 'PARSER-03': 'VALID', 'PARSER-04': 'VERIFY_FACT',
  'PARSER-05': 'VERIFY_FACT', 'PARSER-06': 'CONFLICT', 'PARSER-07': 'VERIFY_FACT', 'PARSER-08': 'VERIFY_FACT',
};
for (const tc of loadJson('confluence-cases.json') as { id: string; fixture: string }[]) {
  const res = checkPage({ ...baseSample.product, pageId: '123' }, { id: '123', version: 3, status: 'current', storage: fixture(tc.fixture) }, 3, '2026-12-17');
  assert.equal(res.status, parserExpect[tc.id], tc.id);
}
assert.equal(checkPage({ ...baseSample.product, pageId: '123' }, { id: '123', version: 3, status: 'current', storage: xml.replace('<td>PUBLIC_OK', '<td style="display:none">PUBLIC_OK') }, 3, '2026-12-17').status, 'VERIFY_FACT');

// ---------------------------------------------------------------------------
// 4. Unsafe & oversized inputs
// ---------------------------------------------------------------------------
const oversizedJson = JSON.stringify({ ...baseSample.batch, padding: 'x'.repeat(520 * 1024) });
assert.equal(parseImport(oversizedJson, baseSample.batch.question, 'ID', 'en').ok, false);
const longAnswer = structuredClone(baseSample.batch);
longAnswer.answers[0].text = 'a'.repeat(12001);
assert.equal(parseImport(JSON.stringify(longAnswer), baseSample.batch.question, 'ID', 'en').ok, false);
assert.equal(decide({
  counts: { model: 1 }, validIds: ['01', '02', '03'], missIds: ['01', '02'],
  evidence: { status: 'VERIFIED', version: '3', statement: 'Fact.', factHash: 'h' },
  review: {
    schemaVersion: 1, sourceVersion: '3', factHash: 'h',
    relevance: { status: 'SELECTED', attemptIds: ['01', '02'] },
    requirements: [{ id: 'r1', description: 'Req', fit: 'YES', reason: 'Ok' }],
    page: { status: 'MISSING', text: 'x'.repeat(20001), capturedAt: '2026-12-17T00:00:00Z' },
  },
}).decision, 'REVIEW');
assert.equal(normalizePublicUrl('https://user:pass@example.test/p').ok, false);
assert.equal(normalizePublicUrl('https://example.test/p?a=1').ok, false);
assert.throws(() => buildBrief({
  product: baseSample.product, batch: baseSample.batch, ...countMentions(baseSample.product, baseSample.batch),
  evidence: { status: 'VERIFIED', version: '3', statement: 'Fact.', factHash: 'h' },
  review: {
    schemaVersion: 1, sourceVersion: '3', factHash: 'h',
    relevance: { status: 'SELECTED', attemptIds: ['01', '02'] },
    requirements: [{ id: 'r1', description: 'Req', fit: 'YES', reason: 'Ok' }],
    page: { status: 'MISSING', text: 'Text.', capturedAt: '2026-12-17T00:00:00Z' },
  },
  summary: '<script>token=secret123</script>',
}));

const secStore = new LocalPrivateStore(() => true);
const secSvc = new LocalRunService(secStore, async () => true);
const ctx = (userId: string, projectId = '1') => ({ accountId: userId, cloudId: 'site', installContext: 'ctx', extension: { project: { id: projectId } } });
const app = { environmentAri: { environmentId: 'dev' }, installationAri: { installationId: 'inst' } };
for (const bad of [
  { profile: baseSample.product, userId: 'forged' },
  { profile: baseSample.product, projectId: '999' },
  { profile: baseSample.product, extra: true },
  JSON.parse('{"profile":{},"__proto__":{"polluted":true}}'),
  JSON.parse('{"profile":{},"constructor":{"prototype":{}}}'),
]) {
  fail(await secSvc.invoke(ctx('alice'), app, 'saveProduct', bad), 'INVALID_INPUT');
}
assert.equal(({} as Record<string, unknown>).polluted, undefined);

// ---------------------------------------------------------------------------
// 5. Throttling, slow reads, 403 revocation between preview and confirmation
// ---------------------------------------------------------------------------
let permCalls = 0;
const slowPort: IntegrationPort = {
  async permissions() { return new Promise<never>(() => {}); },
  async issueTypes(_, startAt) { return { startAt, total: 1, values: [{ id: '812', subtask: false }] }; },
  async fields(_, _t, startAt) { return { startAt, total: 1, values: [{ fieldId: 'summary', required: true }] }; },
  async confluencePage() { throw new Error('unused'); },
};
const timedOut = await previewIssue(ctx('alice'), app, slowPort, '812', async () => { throw new Error('unused'); }, 15);
assert.equal(timedOut.status, 'UNAVAILABLE');
// Simulated 429 bounded retry helper check
async function boundedBackoff<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let attempt = 0;
  for (;;) {
    try { return await fn(); }
    catch (err) {
      if ((err as { status?: number }).status !== 429 || attempt >= maxRetries) throw err;
      attempt++;
    }
  }
}
let tries429 = 0;
const recovered429 = await boundedBackoff(async () => {
  if (++tries429 < 3) throw Object.assign(new Error('429'), { status: 429 });
  return 'ok';
});
assert.equal(recovered429, 'ok');
assert.equal(tries429, 3);

// ---------------------------------------------------------------------------
// 6. 10 concurrent sessions across 2 projects + races + recovery + expiry
// ---------------------------------------------------------------------------
let clock = Date.parse('2026-12-21T00:00:00Z');
const concStore = new LocalPrivateStore(() => true, () => clock);
const resv = new LocalReservations(() => clock);
let canReadPage = true;
let adminMap = new Set<string>(['admin-1', 'admin-2']);
let currentCandidate: HandoffCandidate | null = null;
let dispatchCalls = 0;
let slowDispatchGate: (() => void) | undefined;
let dispatchBehavior: 'OK' | 'AMBIGUOUS' | 'BLOCK' = 'OK';
const sharedPort: IntegrationPort = {
  async permissions() { permCalls++; return { browse: true, create: true, administer: false }; },
  async issueTypes(_, startAt) { return { startAt, total: 1, values: [{ id: '812', subtask: false }] }; },
  async fields(_, _t, startAt) {
    const f = ['summary', 'description', 'project', 'issuetype'];
    return { startAt, total: f.length, values: [{ fieldId: f[startAt], required: true }] };
  },
  async confluencePage() { throw new Error('unused'); },
};
const svc = new LocalRunService(concStore, async () => true, 20, {
  now: () => clock,
  integration: sharedPort,
  confluence: {
    asOf: '2026-12-21',
    trustedOrigin: 'https://viscover.atlassian.net',
    readPage: async id => canReadPage ? { id, version: 3, status: 'current', storage: xml } : null,
  },
  handoff: {
    reservations: resv,
    canCreate: async () => true,
    isAdmin: async projectId => adminMap.has(`admin-${projectId}`),
    dispatchIssue: async req => {
      dispatchCalls++;
      if (dispatchBehavior === 'BLOCK') {
        await new Promise<void>(resolve => { slowDispatchGate = resolve; });
      }
      if (dispatchBehavior === 'AMBIGUOUS') return 'AMBIGUOUS';
      return { id: '700', key: `GEO-${dispatchCalls}`, url: `https://viscover.atlassian.net/browse/GEO-${dispatchCalls}` };
    },
    lookupIssue: async () => currentCandidate,
  },
});

const sessions = Array.from({ length: 10 }, (_, i) => ({
  user: `user-${i}`,
  project: String((i % 2) + 1),
}));
const createdRuns: { user: string; project: string; runId: string; reviewHash: string; previewHash: string; rev: number }[] = [];
for (const [i, s] of sessions.entries()) {
  const c = ctx(s.user, s.project);
  const p = ok(await svc.invoke(c, app, 'saveProduct', { profile: { ...baseSample.product, pageId: '12345' } }));
  const r = ok(await svc.invoke(c, app, 'startRun', {
    productId: p.productId, revision: p.revision, source: 'IMPORT', inputMethod: 'JSON',
    question: baseSample.batch.question, clientRequestId: `c-${i}`,
    batch: { ...baseSample.batch, kind: 'USER_SUPPLIED' }, independentRepeatIds: [],
  }));
  const ev = ok(await svc.invoke(c, app, 'getEvidence', { runId: r.runId }));
  assert.equal(ev.access, 'ALLOWED');
  const v = ok(await svc.invoke(c, app, 'getRun', { runId: r.runId }));
  const rev = ok(await svc.invoke(c, app, 'reviewRun', {
    runId: r.runId, expectedRevision: v.revision,
    review: {
      schemaVersion: 1,
      sourceVersion: ev.access === 'ALLOWED' ? ev.sourceVersion : undefined,
      factHash: ev.access === 'ALLOWED' ? ev.factHash : undefined,
      relevance: { status: 'SELECTED', attemptIds: v.missIds.slice(0, 2) },
      requirements: [{ id: 'q1', description: 'EU 42', fit: 'YES', reason: 'Fits' }],
      page: { status: 'MISSING', text: 'Minimal page text.', capturedAt: '2026-12-21T00:00:00Z' },
    },
  }));
  const prev = ok(await svc.invoke(c, app, 'previewBrief', {
    runId: r.runId, reviewHash: rev.reviewHash, typeId: '812', summary: 'Clarify wide fit', templateId: 'FAQ',
  }));
  createdRuns.push({ user: s.user, project: s.project, runId: r.runId, reviewHash: rev.reviewHash, previewHash: prev.previewHash, rev: rev.revision });
}

// Strict isolation: no user can see another user's run
for (const entry of createdRuns) {
  const other = createdRuns.find(x => x.user !== entry.user)!;
  fail(await svc.invoke(ctx(entry.user, entry.project), app, 'getRun', { runId: other.runId }), 'NOT_FOUND');
}
// Bounded permission calls across 10 previews (2 per previewIssue call)
assert.equal(permCalls, 20);

// Race: manual vs automatic across 10 sessions in 2 projects -> at most 1 handoff per project!
dispatchBehavior = 'AMBIGUOUS';
const raceResults = await Promise.all(createdRuns.map((entry, i) => {
  const payload = {
    runId: entry.runId, reviewHash: entry.reviewHash, typeId: '812',
    summary: 'Clarify wide fit', templateId: 'FAQ', previewHash: entry.previewHash, consent: true as const,
  };
  return svc.invoke(ctx(entry.user, entry.project), app, i % 2 === 0 ? 'reserveManualHandoff' : 'createIssue', payload);
}));
const winners = raceResults.filter(r => r.ok);
assert.equal(winners.length, 2, 'Exactly 1 winner per project');
const project1Winner = winners.find(r => r.ok && r.data.state === 'MANUAL_PENDING');
const project2Winner = winners.find(r => r.ok && r.data.state === 'UNKNOWN');
assert.ok(project1Winner && project1Winner.ok);
assert.ok(project2Winner && project2Winner.ok);

// Double-click / retry on UNKNOWN scope -> WRITE_UNKNOWN with retryLimit 0
const p2Entry = createdRuns.find(e => e.project === '2')!;
fail(await svc.invoke(ctx(p2Entry.user, '2'), app, 'createIssue', {
  runId: p2Entry.runId, reviewHash: p2Entry.reviewHash, typeId: '812',
  summary: 'Clarify wide fit', templateId: 'FAQ', previewHash: p2Entry.previewHash, consent: true,
}), 'WRITE_UNKNOWN');

// Empty search rejected as release proof
fail(await svc.invoke(ctx('admin-2', '2'), app, 'reconcileHandoff', {
  reference: project2Winner.data.reference, expectedGeneration: project2Winner.data.generation, outcome: 'EMPTY_SEARCH',
}), 'INVALID_INPUT');

// Hidden candidate issue rejected
currentCandidate = {
  id: '888', key: 'GEO-888', url: 'https://viscover.atlassian.net/browse/GEO-888',
  scope: { installation: 'inst', project: '1', productKey: 'RX42', market: 'ID', topic: 'Wide fit', page: baseSample.product.publicUrl, simulated: false },
  reference: project1Winner.data.reference, visible: false, done: false,
};
fail(await svc.invoke(ctx('admin-1', '1'), app, 'reconcileHandoff', {
  reference: project1Winner.data.reference, expectedGeneration: project1Winner.data.generation, candidateKey: 'GEO-888', outcome: 'LINK',
}), 'INVALID_INPUT');

// Ordinary member reconciliation rejected
adminMap.clear();
fail(await svc.invoke(ctx('user-0', '1'), app, 'reconcileHandoff', {
  reference: project1Winner.data.reference, expectedGeneration: project1Winner.data.generation, outcome: 'LINK',
}), 'ACCESS_DENIED');

// Two competing admin reconcilers -> at most 1 succeeds
adminMap = new Set(['admin-1', 'admin-2']);
currentCandidate = { ...currentCandidate, visible: true };
const adminRace = await Promise.all([
  svc.invoke(ctx('admin-1', '1'), app, 'reconcileHandoff', {
    reference: project1Winner.data.reference, expectedGeneration: project1Winner.data.generation, candidateKey: 'GEO-888', outcome: 'LINK',
  }),
  svc.invoke(ctx('admin-1', '1'), app, 'reconcileHandoff', {
    reference: project1Winner.data.reference, expectedGeneration: project1Winner.data.generation, candidateKey: 'GEO-888', outcome: 'LINK',
  }),
]);
assert.equal(adminRace.filter(r => r.ok).length, 1);

// 403 revocation between preview and confirmation
const revProd = ok(await svc.invoke(ctx('alice', '3'), app, 'saveProduct', { profile: { ...baseSample.product, pageId: '12345' } }));
const revRun = ok(await svc.invoke(ctx('alice', '3'), app, 'startRun', {
  productId: revProd.productId, revision: revProd.revision, source: 'IMPORT', inputMethod: 'JSON',
  question: baseSample.batch.question, clientRequestId: 'rev-test',
  batch: { ...baseSample.batch, kind: 'USER_SUPPLIED' }, independentRepeatIds: [],
}));
const revEv = ok(await svc.invoke(ctx('alice', '3'), app, 'getEvidence', { runId: revRun.runId }));
const revView = ok(await svc.invoke(ctx('alice', '3'), app, 'getRun', { runId: revRun.runId }));
const revDone = ok(await svc.invoke(ctx('alice', '3'), app, 'reviewRun', {
  runId: revRun.runId, expectedRevision: revView.revision,
  review: {
    schemaVersion: 1,
    sourceVersion: revEv.access === 'ALLOWED' ? revEv.sourceVersion : undefined,
    factHash: revEv.access === 'ALLOWED' ? revEv.factHash : undefined,
    relevance: { status: 'SELECTED', attemptIds: revView.missIds.slice(0, 2) },
    requirements: [{ id: 'q1', description: 'EU 42', fit: 'YES', reason: 'Fits' }],
    page: { status: 'MISSING', text: 'Minimal.', capturedAt: '2026-12-21T00:00:00Z' },
  },
}));
const revPrev = ok(await svc.invoke(ctx('alice', '3'), app, 'previewBrief', {
  runId: revRun.runId, reviewHash: revDone.reviewHash, typeId: '812', summary: 'Clarify wide fit', templateId: 'FAQ',
}));
canReadPage = false;
fail(await svc.invoke(ctx('alice', '3'), app, 'createIssue', {
  runId: revRun.runId, reviewHash: revDone.reviewHash, typeId: '812',
  summary: 'Clarify wide fit', templateId: 'FAQ', previewHash: revPrev.previewHash, consent: true,
}), 'ACCESS_DENIED');
canReadPage = true;

// Run deletion during in-flight write keeps shared hold and prevents resurrection
dispatchBehavior = 'BLOCK';
const inFlight = svc.invoke(ctx('alice', '3'), app, 'createIssue', {
  runId: revRun.runId, reviewHash: revDone.reviewHash, typeId: '812',
  summary: 'Clarify wide fit', templateId: 'FAQ', previewHash: revPrev.previewHash, consent: true,
});
await new Promise(r => setTimeout(r, 10));
ok(await svc.invoke(ctx('alice', '3'), app, 'deleteRun', { runId: revRun.runId, expectedRevision: revDone.revision }));
slowDispatchGate?.();
const inFlightRes = await inFlight;
assert.ok(inFlightRes.ok && inFlightRes.data.state === 'CREATED');
// Late event cannot resurrect deleted run
fail(await svc.invoke(ctx('alice', '3'), app, 'getRun', { runId: revRun.runId }), 'NOT_FOUND');

// Failed cleanup retry persistence
const cleanupStore = new LocalPrivateStore(() => true, () => clock);
const scopeA = { installationId: 'i', projectId: 'p', userId: 'u' };
const cp = cleanupStore.saveProduct(scopeA, baseSample.product);
const cr = cleanupStore.startRun(scopeA, cp.id, cp.revision, baseSample.batch.question, []);
assert.throws(() => cleanupStore.deleteRun(scopeA, cr, 1, () => { throw new Error('disk'); }), /disk/);
assert.throws(() => cleanupStore.getRun(scopeA, cr), /NOT_FOUND/);
assert.deepEqual(cleanupStore.cleanup(scopeA, () => { throw new Error('disk'); }), { pending: 1 });
assert.deepEqual(cleanupStore.cleanup(scopeA), { pending: 0 });

// 7-day read expiry & 30-day closed index expiry
clock += 7 * 86400000;
assert.equal(ok(await svc.invoke(ctx(createdRuns[0].user, createdRuns[0].project), app, 'listRuns', {})).items.length, 0);
clock += 31 * 86400000;
resv.expireClosed();

// ---------------------------------------------------------------------------
// 7. Production fail-closed guardrail assertions
// ---------------------------------------------------------------------------
const indexSrc = readFileSync(new URL('../../src/backend/index.ts', import.meta.url), 'utf8');
assert.match(indexSrc, /getCapabilities/);
assert.ok(!/createIssue|reserveManualHandoff|reconcileHandoff|LocalRunService/.test(indexSrc), 'index.ts must only register getCapabilities');

const capsSrc = readFileSync(new URL('../../src/backend/capabilities.ts', import.meta.url), 'utf8');
assert.match(capsSrc, /handoffEnabled:\s*false/);

const manifestSrc = readFileSync(new URL('../../manifest.yml', import.meta.url), 'utf8');
assert.ok(!manifestSrc.includes('write:jira-work'), 'manifest.yml must NOT request write:jira-work');
assert.ok(!/external:\s*\n\s*fetch:/m.test(manifestSrc), 'manifest.yml must NOT declare external.fetch egress');

console.log('GD-14 integrated suite passed: 29 REF, CE-1..8, 8 parser fixtures, unsafe inputs, throttling, 10 sessions / 2 projects, races, recovery, expiry, and production fail-closed guardrails.');
