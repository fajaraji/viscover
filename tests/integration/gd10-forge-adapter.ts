import assert from 'node:assert/strict';
import {
  CLOSED_RETENTION_MS,
  FORGE_HARD_INVOCATION_CEILING_MS,
  ForgeReservationLedger,
  canonicalScopeKey,
  computeReservationPreviewHash,
  type CandidateIssue,
  type CustomEntityStorePort,
  type ForgeReservationRecord,
  type ReleaseProof,
  type ReservationAdmin,
  type ReservationCheck,
  type ReservationScope,
} from '../../src/backend/gd10/forge-reservation.ts';

function clone(record: ForgeReservationRecord): ForgeReservationRecord {
  return {
    ...record,
    ...(record.issue ? { issue: { ...record.issue } } : {}),
    ...(record.adminAudit ? { adminAudit: { ...record.adminAudit } } : {}),
  };
}

class InMemoryCustomEntityStore implements CustomEntityStorePort {
  private readonly rows = new Map<string, ForgeReservationRecord>();
  gets = 0;
  creates = 0;
  sets = 0;
  deletes = 0;
  failNextSet: 'THROW' | 'CONFLICT' | null = null;
  yieldBeforeWrite = false;

  get writes(): number {
    return this.creates + this.sets + this.deletes;
  }

  resetCounts(): void {
    this.gets = 0;
    this.creates = 0;
    this.sets = 0;
    this.deletes = 0;
  }

  peek(scopeKey: string): ForgeReservationRecord | null {
    const row = this.rows.get(scopeKey);
    return row ? clone(row) : null;
  }

  async get(scopeKey: string): Promise<ForgeReservationRecord | null> {
    this.gets++;
    const row = this.rows.get(scopeKey);
    return row ? clone(row) : null;
  }

  async createExclusive(
    scopeKey: string,
    record: ForgeReservationRecord,
  ): Promise<{ ok: true } | { ok: false; reason: 'ALREADY_EXISTS' }> {
    if (this.yieldBeforeWrite) await Promise.resolve();
    this.creates++;
    if (this.rows.has(scopeKey)) {
      return { ok: false, reason: 'ALREADY_EXISTS' };
    }
    this.rows.set(scopeKey, clone(record));
    return { ok: true };
  }

  async conditionalSet(
    scopeKey: string,
    expectedRevision: number,
    expectedGeneration: number,
    next: ForgeReservationRecord,
  ): Promise<{ ok: true } | { ok: false; reason: 'CONFLICT' | 'NOT_FOUND' }> {
    if (this.yieldBeforeWrite) await Promise.resolve();
    this.sets++;
    if (this.failNextSet === 'THROW') {
      this.failNextSet = null;
      throw new Error('SIMULATED_STORE_WRITE_FAILURE');
    }
    if (this.failNextSet === 'CONFLICT') {
      this.failNextSet = null;
      return { ok: false, reason: 'CONFLICT' };
    }
    const existing = this.rows.get(scopeKey);
    if (!existing) {
      return { ok: false, reason: 'NOT_FOUND' };
    }
    if (existing.revision !== expectedRevision || existing.generation !== expectedGeneration) {
      return { ok: false, reason: 'CONFLICT' };
    }
    this.rows.set(scopeKey, clone(next));
    return { ok: true };
  }

  async conditionalDelete(
    scopeKey: string,
    expectedRevision: number,
    expectedGeneration: number,
  ): Promise<{ ok: true } | { ok: false; reason: 'CONFLICT' | 'NOT_FOUND' }> {
    if (this.yieldBeforeWrite) await Promise.resolve();
    this.deletes++;
    const existing = this.rows.get(scopeKey);
    if (!existing) {
      return { ok: false, reason: 'NOT_FOUND' };
    }
    if (existing.revision !== expectedRevision || existing.generation !== expectedGeneration) {
      return { ok: false, reason: 'CONFLICT' };
    }
    this.rows.delete(scopeKey);
    return { ok: true };
  }
}

let clock = 1_000_000;
const store = new InMemoryCustomEntityStore();
const ledger = new ForgeReservationLedger(store, () => clock);

const scopeA: ReservationScope = {
  installation: 'install-1',
  project: '10001',
  productKey: 'RX42',
  market: 'ID',
  topic: 'toe-box-width',
  page: 'https://example.test/products/rx42',
  simulated: false,
};

const baseCheck: ReservationCheck = {
  ...scopeA,
  user: 'member-a',
  run: 'run-1',
  expiresAt: clock + 60_000,
  evidenceHash: 'ev-1',
  reviewHash: 'rev-1',
  payloadHash: 'pay-1',
  fieldsSupported: true,
  ready: true,
  browse: true,
  create: true,
  sourceAccess: true,
};

const adminA: ReservationAdmin = {
  ...scopeA,
  user: 'admin-a',
  admin: true,
  browse: true,
  sourceAccess: true,
};

// Verify canonical scope key normalization and strict rejections
assert.equal(
  canonicalScopeKey({ ...scopeA, page: 'https://example.test/products/rx42#section' }),
  canonicalScopeKey(scopeA),
);
assert.throws(() => canonicalScopeKey({ ...scopeA, page: 'https://example.test/products/rx42?ref=1' }), /RESERVATION_INVALID_SCOPE/);
assert.throws(() => canonicalScopeKey({ ...scopeA, page: 'https://user:pass@example.test/products/rx42' }), /RESERVATION_INVALID_SCOPE/);
assert.throws(() => canonicalScopeKey({ ...scopeA, page: 'http://example.test/products/rx42' }), /RESERVATION_INVALID_SCOPE/);
assert.throws(() => canonicalScopeKey({ ...scopeA, productKey: '   ' }), /RESERVATION_INVALID_SCOPE/);

// 1. Preview takes zero lock; previewHash mismatch, wrong consent, and stale generation rejected.
store.resetCounts();
const preview1 = await ledger.preview(baseCheck);
assert.equal(store.gets, 1);
assert.equal(store.writes, 0, 'preview must not write to custom entity store');
assert.equal(preview1.generation, 0);
assert.equal(
  preview1.previewHash,
  computeReservationPreviewHash({
    scopeKey: preview1.scopeKey,
    generation: preview1.generation,
    reference: preview1.reference,
    payloadHash: preview1.payloadHash,
    evidenceHash: preview1.evidenceHash,
    reviewHash: preview1.reviewHash,
    fieldsSupported: preview1.fieldsSupported,
  }),
);

await assert.rejects(() => ledger.claim(preview1, baseCheck, false), /RESERVATION_CONSENT_REQUIRED/);
await assert.rejects(
  () => ledger.claim({ ...preview1, previewHash: '0'.repeat(64) }, baseCheck, true),
  /RESERVATION_PREVIEW_MISMATCH/,
);
await assert.rejects(
  () => ledger.claim({ ...preview1, generation: 2 }, baseCheck, true),
  /RESERVATION_PREVIEW_MISMATCH/,
);
await assert.rejects(
  () => ledger.claim(preview1, { ...baseCheck, payloadHash: 'pay-edited' }, true),
  /RESERVATION_PREVIEW_MISMATCH/,
);
await assert.rejects(
  () => ledger.claim(preview1, { ...baseCheck, evidenceHash: 'ev-edited' }, true),
  /RESERVATION_PREVIEW_MISMATCH/,
);
await assert.rejects(
  () => ledger.claim(preview1, { ...baseCheck, sourceAccess: false }, true),
  /RESERVATION_ACCESS_DENIED/,
);
await assert.rejects(
  () => ledger.claim(preview1, { ...baseCheck, fieldsSupported: false }, true),
  /RESERVATION_PREVIEW_MISMATCH/,
);
assert.equal(store.writes, 0);

// 2. Exclusive claim under concurrent race (5 simultaneous workers + auto vs manual race).
store.yieldBeforeWrite = true;
const contenders: ReservationCheck[] = Array.from({ length: 5 }, (_, i) => ({
  ...baseCheck,
  user: `worker-${i}`,
  run: `run-${i}`,
  fieldsSupported: i % 2 === 0,
}));
const contenderTokens = await Promise.all(contenders.map(c => ledger.preview(c)));
const claimResults = await Promise.allSettled(
  contenders.map((c, i) => ledger.claim(contenderTokens[i], c, true)),
);
const claimWinners = claimResults.filter(r => r.status === 'fulfilled');
assert.equal(claimWinners.length, 1, 'exactly 1 of 5 competing workers may claim the scope');
const wonRecord = claimWinners[0].value;
const winnerIndex = claimResults.findIndex(r => r.status === 'fulfilled');
const winnerCheck = contenders[winnerIndex];
assert.equal(wonRecord.generation, 1);
assert.equal(wonRecord.revision, 1);
assert.equal(wonRecord.invocationDeadlineAt, clock + FORGE_HARD_INVOCATION_CEILING_MS);
assert.equal(wonRecord.state, winnerCheck.fieldsSupported ? 'PENDING' : 'MANUAL_PENDING');
store.yieldBeforeWrite = false;

// Cleanly cancel the 5-worker winner before dispatch to test explicit auto vs manual race next.
const cancelResult = await ledger.reconcileRelease(
  adminA,
  scopeA,
  wonRecord.generation,
  wonRecord.revision,
  { kind: 'CANCELLED_BEFORE_DISPATCH' },
);
assert.equal(cancelResult.released, true);

// Auto vs manual 2-way race
const autoCheck: ReservationCheck = { ...baseCheck, user: 'auto-user', fieldsSupported: true };
const manualCheck: ReservationCheck = { ...baseCheck, user: 'manual-user', fieldsSupported: false };
const autoToken = await ledger.preview(autoCheck);
const manualToken = await ledger.preview(manualCheck);
store.yieldBeforeWrite = true;
const pairRace = await Promise.allSettled([
  ledger.claim(autoToken, autoCheck, true),
  ledger.claim(manualToken, manualCheck, true),
]);
store.yieldBeforeWrite = false;
assert.equal(pairRace.filter(r => r.status === 'fulfilled').length, 1);
const pairWinner = pairRace.find(r => r.status === 'fulfilled')!.value;
await ledger.reconcileRelease(adminA, scopeA, pairWinner.generation, pairWinner.revision, {
  kind: 'CANCELLED_BEFORE_DISPATCH',
});

// 3. Pre-dispatch permission/evidence revocation fences worker; stale worker past ceiling cannot markDispatched.
const fenceScope: ReservationScope = { ...scopeA, topic: 'fencing-test' };
const fenceCheck: ReservationCheck = { ...baseCheck, ...fenceScope, fieldsSupported: true };
const fenceToken = await ledger.preview(fenceCheck);
const fenceRecord = await ledger.claim(fenceToken, fenceCheck, true);

await assert.rejects(
  () => ledger.markDispatched(fenceScope, fenceRecord.generation, fenceRecord.revision, { ...fenceCheck, sourceAccess: false }),
  /RESERVATION_ACCESS_DENIED/,
);
await assert.rejects(
  () => ledger.markDispatched(fenceScope, fenceRecord.generation, fenceRecord.revision, { ...fenceCheck, create: false }),
  /RESERVATION_ACCESS_DENIED/,
);
await assert.rejects(
  () => ledger.markDispatched(fenceScope, fenceRecord.generation, fenceRecord.revision, { ...fenceCheck, ready: false }),
  /RESERVATION_ACCESS_DENIED/,
);
await assert.rejects(
  () => ledger.markDispatched(fenceScope, fenceRecord.generation, fenceRecord.revision, { ...fenceCheck, evidenceHash: 'ev-stale' }),
  /RESERVATION_PREVIEW_MISMATCH/,
);
await assert.rejects(
  () => ledger.markDispatched(fenceScope, fenceRecord.generation, fenceRecord.revision, { ...fenceCheck, payloadHash: 'pay-stale' }),
  /RESERVATION_PREVIEW_MISMATCH/,
);
await assert.rejects(
  () => ledger.markDispatched(fenceScope, fenceRecord.generation, fenceRecord.revision + 1, fenceCheck),
  /RESERVATION_CONFLICT/,
);

// Advance clock to exact ceiling (30 s): stale worker must be fenced.
clock += FORGE_HARD_INVOCATION_CEILING_MS;
await assert.rejects(
  () => ledger.markDispatched(fenceScope, fenceRecord.generation, fenceRecord.revision, fenceCheck),
  /RESERVATION_CEILING_EXCEEDED/,
);
assert.equal(store.peek(fenceRecord.scopeKey)?.dispatched, false);

// 4. Single-shot dispatch -> CREATED; ambiguous -> UNKNOWN; failed conditionalSet leaves PENDING (fail-closed).
const happyScope: ReservationScope = { ...scopeA, topic: 'happy-dispatch' };
const happyCheck: ReservationCheck = { ...baseCheck, ...happyScope, expiresAt: clock + 60_000 };
const happyClaim = await ledger.claim(await ledger.preview(happyCheck), happyCheck, true);
const happyDispatched = await ledger.markDispatched(happyScope, happyClaim.generation, happyClaim.revision, happyCheck);
assert.equal(happyDispatched.dispatched, true);
assert.equal(happyDispatched.revision, 2);
await assert.rejects(
  () => ledger.markDispatched(happyScope, happyDispatched.generation, happyDispatched.revision, happyCheck),
  /RESERVATION_INVALID_STATE/,
);
const happyCreated = await ledger.recordDispatchResult(happyScope, happyDispatched.generation, happyDispatched.revision, {
  id: '2001',
  key: 'GEO-1',
});
assert.equal(happyCreated.state, 'CREATED');
assert.deepEqual(happyCreated.issue, { id: '2001', key: 'GEO-1' });

// Ambiguous outcome -> UNKNOWN
const ambScope: ReservationScope = { ...scopeA, topic: 'ambiguous-dispatch' };
const ambCheck: ReservationCheck = { ...baseCheck, ...ambScope, expiresAt: clock + 60_000 };
const ambClaim = await ledger.claim(await ledger.preview(ambCheck), ambCheck, true);
const ambDispatched = await ledger.markDispatched(ambScope, ambClaim.generation, ambClaim.revision, ambCheck);
const ambUnknown = await ledger.recordDispatchResult(ambScope, ambDispatched.generation, ambDispatched.revision, 'AMBIGUOUS');
assert.equal(ambUnknown.state, 'UNKNOWN');

// Simulated conditionalSet throw on recordDispatchResult -> stays PENDING (dispatched: true), fail-closed
const crashScope: ReservationScope = { ...scopeA, topic: 'crash-after-dispatch' };
const crashCheck: ReservationCheck = { ...baseCheck, ...crashScope, expiresAt: clock + 60_000 };
const crashClaim = await ledger.claim(await ledger.preview(crashCheck), crashCheck, true);
const crashDispatched = await ledger.markDispatched(crashScope, crashClaim.generation, crashClaim.revision, crashCheck);
store.failNextSet = 'THROW';
await assert.rejects(
  () => ledger.recordDispatchResult(crashScope, crashDispatched.generation, crashDispatched.revision, { id: '2002', key: 'GEO-2' }),
  /SIMULATED_STORE_WRITE_FAILURE/,
);
const stillPending = store.peek(crashDispatched.scopeKey);
assert.equal(stillPending?.state, 'PENDING');
assert.equal(stillPending?.dispatched, true);
await assert.rejects(() => ledger.preview(crashCheck), /RESERVATION_HOLD_ACTIVE/);
await assert.rejects(
  () => ledger.markDispatched(crashScope, crashDispatched.generation, crashDispatched.revision, crashCheck),
  /RESERVATION_INVALID_STATE/,
);

// Simulated conditionalSet CONFLICT on recordDispatchResult -> stays PENDING (dispatched: true)
store.failNextSet = 'CONFLICT';
await assert.rejects(
  () => ledger.recordDispatchResult(crashScope, crashDispatched.generation, crashDispatched.revision, { id: '2002', key: 'GEO-2' }),
  /RESERVATION_CONFLICT/,
);
assert.equal(store.peek(crashDispatched.scopeKey)?.state, 'PENDING');

// 5. reconcileRelease with ADMIN_VERIFIED_NONCREATION
const ambAdmin: ReservationAdmin = { ...adminA, ...ambScope };
const validNonCreationProof: ReleaseProof = {
  kind: 'ADMIN_VERIFIED_NONCREATION',
  adminConfirmedNoIssueInJira: true,
  note: 'Verified in Jira audit logs and issue search across all types.',
};
// Before 30 s ceiling -> REJECTED
clock = ambClaim.createdAt + FORGE_HARD_INVOCATION_CEILING_MS - 1;
await assert.rejects(
  () => ledger.reconcileRelease(ambAdmin, ambScope, ambUnknown.generation, ambUnknown.revision, validNonCreationProof),
  /RESERVATION_CEILING_ACTIVE/,
);
// Advance to exact 30 s ceiling
clock = ambClaim.createdAt + FORGE_HARD_INVOCATION_CEILING_MS;
// Non-admin -> REJECTED
await assert.rejects(
  () => ledger.reconcileRelease({ ...ambAdmin, admin: false }, ambScope, ambUnknown.generation, ambUnknown.revision, validNonCreationProof),
  /RESERVATION_ACCESS_DENIED/,
);
// Lost sourceAccess -> REJECTED
await assert.rejects(
  () => ledger.reconcileRelease({ ...ambAdmin, sourceAccess: false }, ambScope, ambUnknown.generation, ambUnknown.revision, validNonCreationProof),
  /RESERVATION_ACCESS_DENIED/,
);
// Missing adminConfirmedNoIssueInJira: true -> REJECTED
await assert.rejects(
  () =>
    ledger.reconcileRelease(ambAdmin, ambScope, ambUnknown.generation, ambUnknown.revision, {
      kind: 'ADMIN_VERIFIED_NONCREATION',
      adminConfirmedNoIssueInJira: false,
      note: 'Verified in Jira audit logs that no issue exists.',
    } as unknown as ReleaseProof),
  /RESERVATION_INVALID_PROOF/,
);
// Short note (< 10 chars) -> REJECTED
await assert.rejects(
  () =>
    ledger.reconcileRelease(ambAdmin, ambScope, ambUnknown.generation, ambUnknown.revision, {
      kind: 'ADMIN_VERIFIED_NONCREATION',
      adminConfirmedNoIssueInJira: true,
      note: 'Too short',
    }),
  /RESERVATION_INVALID_PROOF/,
);

// 6. EMPTY_SEARCH runtime proof explicitly rejected.
await assert.rejects(
  () =>
    ledger.reconcileRelease(
      ambAdmin,
      ambScope,
      ambUnknown.generation,
      ambUnknown.revision,
      { kind: 'EMPTY_SEARCH' } as unknown as ReleaseProof,
    ),
  /RESERVATION_INVALID_PROOF/,
);
await assert.rejects(
  () =>
    ledger.reconcileRelease(
      ambAdmin,
      ambScope,
      ambUnknown.generation,
      ambUnknown.revision,
      null as unknown as ReleaseProof,
    ),
  /RESERVATION_INVALID_PROOF/,
);

// 7. CANCELLED_BEFORE_DISPATCH rejected once dispatched; REJECTED rejected on manual handoff.
await assert.rejects(
  () => ledger.reconcileRelease(ambAdmin, ambScope, ambUnknown.generation, ambUnknown.revision, { kind: 'CANCELLED_BEFORE_DISPATCH' }),
  /RESERVATION_INVALID_PROOF/,
);
const manualScope: ReservationScope = { ...scopeA, topic: 'manual-handoff' };
const manualAdmin: ReservationAdmin = { ...adminA, ...manualScope };
const manualCheck2: ReservationCheck = { ...baseCheck, ...manualScope, expiresAt: clock + 60_000, fieldsSupported: false };
const manualClaim = await ledger.claim(await ledger.preview(manualCheck2), manualCheck2, true);
assert.equal(manualClaim.state, 'MANUAL_PENDING');
await assert.rejects(
  () => ledger.markDispatched(manualScope, manualClaim.generation, manualClaim.revision, { ...manualCheck2, fieldsSupported: true }),
  /RESERVATION_INVALID_STATE/,
);
await assert.rejects(
  () => ledger.reconcileRelease(manualAdmin, manualScope, manualClaim.generation, manualClaim.revision, { kind: 'REJECTED' }),
  /RESERVATION_INVALID_PROOF/,
);

// Now release ambUnknown after ceiling with valid proof -> ACCEPTED
const releasedAmb = await ledger.reconcileRelease(
  ambAdmin,
  ambScope,
  ambUnknown.generation,
  ambUnknown.revision,
  validNonCreationProof,
);
assert.equal(releasedAmb.released, true);
assert.equal(store.peek(ambUnknown.scopeKey), null);

// 8. Two competing admin reconcilers (reconcileLink race and reconcileRelease race) -> exactly 1 succeeds.
const linkRaceScope: ReservationScope = { ...scopeA, topic: 'admin-link-race' };
const linkRaceAdmin: ReservationAdmin = { ...adminA, ...linkRaceScope };
const linkRaceCheck: ReservationCheck = { ...baseCheck, ...linkRaceScope, expiresAt: clock + 60_000 };
const lrClaim = await ledger.claim(await ledger.preview(linkRaceCheck), linkRaceCheck, true);
const lrDispatched = await ledger.markDispatched(linkRaceScope, lrClaim.generation, lrClaim.revision, linkRaceCheck);
const lrUnknown = await ledger.recordDispatchResult(linkRaceScope, lrDispatched.generation, lrDispatched.revision, 'AMBIGUOUS');

const validCandidate: CandidateIssue = {
  id: '3001',
  key: 'GEO-3',
  scope: linkRaceScope,
  reference: lrUnknown.reference,
  visible: true,
};

// 9. Hidden candidate, wrong reference, wrong scope rejected on reconcileLink.
await assert.rejects(
  () => ledger.reconcileLink(linkRaceAdmin, linkRaceScope, lrUnknown.generation, lrUnknown.revision, { ...validCandidate, visible: false }),
  /RESERVATION_INVALID_CANDIDATE/,
);
await assert.rejects(
  () => ledger.reconcileLink(linkRaceAdmin, linkRaceScope, lrUnknown.generation, lrUnknown.revision, { ...validCandidate, reference: 'wrong-ref' }),
  /RESERVATION_INVALID_CANDIDATE/,
);
await assert.rejects(
  () => ledger.reconcileLink(linkRaceAdmin, linkRaceScope, lrUnknown.generation, lrUnknown.revision, { ...validCandidate, scope: scopeA }),
  /RESERVATION_INVALID_CANDIDATE/,
);

store.yieldBeforeWrite = true;
const linkRaceResults = await Promise.allSettled([
  ledger.reconcileLink({ ...linkRaceAdmin, user: 'admin-1' }, linkRaceScope, lrUnknown.generation, lrUnknown.revision, validCandidate),
  ledger.reconcileLink({ ...linkRaceAdmin, user: 'admin-2' }, linkRaceScope, lrUnknown.generation, lrUnknown.revision, validCandidate),
]);
store.yieldBeforeWrite = false;
assert.equal(linkRaceResults.filter(r => r.status === 'fulfilled').length, 1, 'only 1 competing admin link may win');
const linkedRecord = linkRaceResults.find(r => r.status === 'fulfilled')!.value;
assert.equal(linkedRecord.state, 'CREATED');
assert.equal(linkedRecord.adminAudit?.action, 'LINK');

// Competing admin reconcileRelease race on crashScope (past ceiling)
const crashAdmin: ReservationAdmin = { ...adminA, ...crashScope };
clock = crashClaim.createdAt + FORGE_HARD_INVOCATION_CEILING_MS + 1;
store.yieldBeforeWrite = true;
const releaseRaceResults = await Promise.allSettled([
  ledger.reconcileRelease({ ...crashAdmin, user: 'admin-1' }, crashScope, crashDispatched.generation, crashDispatched.revision, validNonCreationProof),
  ledger.reconcileRelease({ ...crashAdmin, user: 'admin-2' }, crashScope, crashDispatched.generation, crashDispatched.revision, validNonCreationProof),
]);
store.yieldBeforeWrite = false;
assert.equal(releaseRaceResults.filter(r => r.status === 'fulfilled').length, 1, 'only 1 competing admin release may win');

// 10. reconcileClose requires done: true; CLOSED requires fresh evidenceHash AND fresh reviewHash to reopen; expireClosed respects 30 days.
await assert.rejects(
  () => ledger.reconcileClose(linkRaceAdmin, linkRaceScope, linkedRecord.generation, linkedRecord.revision, { ...validCandidate, done: false }),
  /RESERVATION_INVALID_CANDIDATE/,
);
await assert.rejects(
  () => ledger.reconcileClose(linkRaceAdmin, linkRaceScope, linkedRecord.generation, linkedRecord.revision, { ...validCandidate, key: 'WRONG-1', done: true }),
  /RESERVATION_INVALID_CANDIDATE/,
);
const closedRecord = await ledger.reconcileClose(
  linkRaceAdmin,
  linkRaceScope,
  linkedRecord.generation,
  linkedRecord.revision,
  { ...validCandidate, done: true },
);
assert.equal(closedRecord.state, 'CLOSED');
assert.equal(closedRecord.closedAt, clock);
assert.equal(closedRecord.adminAudit?.action, 'CLOSE');

// Reopen checks
const reopenBase: ReservationCheck = { ...linkRaceCheck, expiresAt: clock + 60_000 };
await assert.rejects(
  () => ledger.preview(reopenBase),
  /RESERVATION_REOPEN_REQUIRES_FRESH_EVIDENCE/,
);
await assert.rejects(
  () => ledger.preview({ ...reopenBase, evidenceHash: 'ev-2' }),
  /RESERVATION_REOPEN_REQUIRES_FRESH_EVIDENCE/,
);
await assert.rejects(
  () => ledger.preview({ ...reopenBase, reviewHash: 'rev-2' }),
  /RESERVATION_REOPEN_REQUIRES_FRESH_EVIDENCE/,
);
const freshReopenCheck: ReservationCheck = { ...reopenBase, evidenceHash: 'ev-2', reviewHash: 'rev-2' };
const reopenToken = await ledger.preview(freshReopenCheck);
assert.equal(reopenToken.generation, closedRecord.generation);
const reopened = await ledger.claim(reopenToken, freshReopenCheck, true);
assert.equal(reopened.generation, closedRecord.generation + 1);
assert.equal(reopened.revision, closedRecord.revision + 1);
assert.equal(reopened.state, 'PENDING');
assert.equal(reopened.issue, undefined);
assert.equal(reopened.closedAt, undefined);
assert.equal(reopened.adminAudit, undefined);

// Close happyCreated and test 30-day retention in expireClosed
const happyAdmin: ReservationAdmin = { ...adminA, ...happyScope };
const happyClosed = await ledger.reconcileClose(
  happyAdmin,
  happyScope,
  happyCreated.generation,
  happyCreated.revision,
  { id: '2001', key: 'GEO-1', scope: happyScope, reference: happyCreated.reference, visible: true, done: true },
);
assert.equal(happyClosed.state, 'CLOSED');
clock = happyClosed.closedAt! + CLOSED_RETENTION_MS - 1;
assert.deepEqual(await ledger.expireClosed(happyScope), { expired: false });
assert.notEqual(store.peek(happyClosed.scopeKey), null);

clock = happyClosed.closedAt! + CLOSED_RETENTION_MS;
assert.deepEqual(await ledger.expireClosed(happyScope), { expired: true });
assert.equal(store.peek(happyClosed.scopeKey), null);
assert.deepEqual(await ledger.expireClosed(happyScope), { expired: false });

console.log('GD-10 Forge custom-entity reservation adapter passed. Fail-closed two-phase transitions, ceiling fencing, and admin reconciliation verified with zero live writes.');
