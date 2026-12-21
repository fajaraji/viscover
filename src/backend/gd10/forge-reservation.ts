import { createHash, randomUUID } from 'node:crypto';
import { normalizePublicUrl } from '../../shared/gd03-input.ts';

// Owner-approved Alternative Reservation Architecture (Amendment D-Alt):
// Fail-closed two-phase custom-entity reservation with hard invocation-ceiling
// admin reconciliation. Live Jira writes remain disabled until wired in a
// separate approved phase.

export const FORGE_HARD_INVOCATION_CEILING_MS = 30_000;
export const CLOSED_RETENTION_MS = 30 * 86_400_000;

export type ReservationState = 'PENDING' | 'UNKNOWN' | 'MANUAL_PENDING' | 'CREATED' | 'CLOSED';

export type ReservationScope = {
  installation: string;
  project: string;
  productKey: string;
  market: string;
  topic: string;
  page: string;
  simulated: boolean;
};

export type ReservationCheck = ReservationScope & {
  user: string;
  run: string;
  expiresAt: number;
  evidenceHash: string;
  reviewHash: string;
  payloadHash: string;
  fieldsSupported: boolean;
  ready: boolean;
  browse: boolean;
  create: boolean;
  sourceAccess: boolean;
};

export type ReservationAdmin = ReservationScope & {
  user: string;
  admin: boolean;
  browse: boolean;
  sourceAccess: boolean;
};

export type CandidateIssue = {
  id: string;
  key: string;
  scope: ReservationScope;
  reference: string;
  visible: boolean;
  done?: boolean;
};

export type AdminAudit = {
  actorUserId: string;
  action: 'LINK' | 'RELEASE' | 'CLOSE';
  at: number;
  note: string;
};

export type ForgeReservationRecord = {
  scopeKey: string;
  state: ReservationState;
  generation: number;
  revision: number;
  reference: string;
  manual: boolean;
  dispatched: boolean;
  payloadHash: string;
  evidenceHash: string;
  reviewHash: string;
  createdAt: number;
  invocationDeadlineAt: number;
  issue?: { id: string; key: string };
  closedAt?: number;
  adminAudit?: AdminAudit;
};

export type PreviewToken = Readonly<{
  scopeKey: string;
  generation: number;
  reference: string;
  previewHash: string;
  evidenceHash: string;
  reviewHash: string;
  payloadHash: string;
  fieldsSupported: boolean;
}>;

export type ReleaseProof =
  | { kind: 'CANCELLED_BEFORE_DISPATCH' }
  | { kind: 'REJECTED' }
  | { kind: 'ADMIN_VERIFIED_NONCREATION'; adminConfirmedNoIssueInJira: true; note: string };

export interface CustomEntityStorePort {
  get(scopeKey: string): Promise<ForgeReservationRecord | null>;
  createExclusive(
    scopeKey: string,
    record: ForgeReservationRecord,
  ): Promise<{ ok: true } | { ok: false; reason: 'ALREADY_EXISTS' }>;
  conditionalSet(
    scopeKey: string,
    expectedRevision: number,
    expectedGeneration: number,
    next: ForgeReservationRecord,
  ): Promise<{ ok: true } | { ok: false; reason: 'CONFLICT' | 'NOT_FOUND' }>;
  conditionalDelete(
    scopeKey: string,
    expectedRevision: number,
    expectedGeneration: number,
  ): Promise<{ ok: true } | { ok: false; reason: 'CONFLICT' | 'NOT_FOUND' }>;
}

const MIN_ADMIN_NOTE_LENGTH = 10;

function fail(code: string): never {
  throw new Error(code);
}

function nonEmpty(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function cloneRecord(record: ForgeReservationRecord): ForgeReservationRecord {
  return {
    ...record,
    ...(record.issue ? { issue: { ...record.issue } } : {}),
    ...(record.adminAudit ? { adminAudit: { ...record.adminAudit } } : {}),
  };
}

export function canonicalScopeKey(scope: ReservationScope): string {
  if (!scope || typeof scope !== 'object' || typeof scope.page !== 'string' || typeof scope.simulated !== 'boolean') {
    fail('RESERVATION_INVALID_SCOPE');
  }
  const page = normalizePublicUrl(scope.page);
  if (!page.ok) {
    fail('RESERVATION_INVALID_SCOPE');
  }
  const rawFields = [scope.installation, scope.project, scope.productKey, scope.market, scope.topic];
  if (!rawFields.every(nonEmpty)) {
    fail('RESERVATION_INVALID_SCOPE');
  }
  const fields = rawFields.map(v => v.trim());
  return JSON.stringify([...fields, page.value, scope.simulated]);
}

export function computeReservationPreviewHash(input: {
  scopeKey: string;
  generation: number;
  reference: string;
  payloadHash: string;
  evidenceHash: string;
  reviewHash: string;
  fieldsSupported: boolean;
}): string {
  const canonical = JSON.stringify({
    evidenceHash: input.evidenceHash,
    fieldsSupported: input.fieldsSupported,
    generation: input.generation,
    payloadHash: input.payloadHash,
    reference: input.reference,
    reviewHash: input.reviewHash,
    scopeKey: input.scopeKey,
  });
  return createHash('sha256').update(canonical, 'utf8').digest('hex');
}

export class ForgeReservationLedger {
  private readonly store: CustomEntityStorePort;
  private readonly now: () => number;

  constructor(store: CustomEntityStorePort, now: () => number = Date.now) {
    this.store = store;
    this.now = now;
  }

  private validateCheck(check: ReservationCheck): string {
    if (!check || typeof check !== 'object') {
      fail('RESERVATION_PREVIEW_MISMATCH');
    }
    if (check.browse !== true || check.create !== true || check.sourceAccess !== true || check.ready !== true) {
      fail('RESERVATION_ACCESS_DENIED');
    }
    if (!Number.isFinite(check.expiresAt) || this.now() >= check.expiresAt) {
      fail('RESERVATION_EXPIRED');
    }
    if (
      typeof check.fieldsSupported !== 'boolean' ||
      !nonEmpty(check.user) ||
      !nonEmpty(check.run) ||
      !nonEmpty(check.evidenceHash) ||
      !nonEmpty(check.reviewHash) ||
      !nonEmpty(check.payloadHash)
    ) {
      fail('RESERVATION_PREVIEW_MISMATCH');
    }
    return canonicalScopeKey(check);
  }

  private validateAdmin(admin: ReservationAdmin, scope: ReservationScope): string {
    if (!admin || typeof admin !== 'object') {
      fail('RESERVATION_ACCESS_DENIED');
    }
    if (admin.admin !== true || admin.browse !== true || admin.sourceAccess !== true || !nonEmpty(admin.user)) {
      fail('RESERVATION_ACCESS_DENIED');
    }
    const adminScopeKey = canonicalScopeKey(admin);
    const targetScopeKey = canonicalScopeKey(scope);
    if (adminScopeKey !== targetScopeKey) {
      fail('RESERVATION_ACCESS_DENIED');
    }
    return targetScopeKey;
  }

  private validateCandidate(candidate: CandidateIssue, scopeKey: string, reference: string): void {
    if (
      !candidate ||
      typeof candidate !== 'object' ||
      candidate.visible !== true ||
      !nonEmpty(candidate.id) ||
      !nonEmpty(candidate.key) ||
      candidate.reference !== reference
    ) {
      fail('RESERVATION_INVALID_CANDIDATE');
    }
    if (canonicalScopeKey(candidate.scope) !== scopeKey) {
      fail('RESERVATION_INVALID_CANDIDATE');
    }
  }

  async preview(check: ReservationCheck): Promise<PreviewToken> {
    const scopeKey = this.validateCheck(check);
    const current = await this.store.get(scopeKey);
    if (current) {
      if (current.state !== 'CLOSED') {
        fail('RESERVATION_HOLD_ACTIVE');
      }
      if (check.evidenceHash === current.evidenceHash || check.reviewHash === current.reviewHash) {
        fail('RESERVATION_REOPEN_REQUIRES_FRESH_EVIDENCE');
      }
    }
    const generation = current ? current.generation : 0;
    const reference = randomUUID();
    const previewHash = computeReservationPreviewHash({
      scopeKey,
      generation,
      reference,
      payloadHash: check.payloadHash,
      evidenceHash: check.evidenceHash,
      reviewHash: check.reviewHash,
      fieldsSupported: check.fieldsSupported,
    });
    return Object.freeze({
      scopeKey,
      generation,
      reference,
      previewHash,
      evidenceHash: check.evidenceHash,
      reviewHash: check.reviewHash,
      payloadHash: check.payloadHash,
      fieldsSupported: check.fieldsSupported,
    });
  }

  async claim(token: PreviewToken, current: ReservationCheck, consent: boolean): Promise<ForgeReservationRecord> {
    if (consent !== true) {
      fail('RESERVATION_CONSENT_REQUIRED');
    }
    const scopeKey = this.validateCheck(current);
    if (
      !token ||
      typeof token !== 'object' ||
      token.scopeKey !== scopeKey ||
      !nonEmpty(token.reference) ||
      !Number.isSafeInteger(token.generation) ||
      token.generation < 0 ||
      token.payloadHash !== current.payloadHash ||
      token.evidenceHash !== current.evidenceHash ||
      token.reviewHash !== current.reviewHash ||
      token.fieldsSupported !== current.fieldsSupported
    ) {
      fail('RESERVATION_PREVIEW_MISMATCH');
    }
    const expectedHash = computeReservationPreviewHash({
      scopeKey: token.scopeKey,
      generation: token.generation,
      reference: token.reference,
      payloadHash: token.payloadHash,
      evidenceHash: token.evidenceHash,
      reviewHash: token.reviewHash,
      fieldsSupported: token.fieldsSupported,
    });
    if (token.previewHash !== expectedHash) {
      fail('RESERVATION_PREVIEW_MISMATCH');
    }

    const existing = await this.store.get(scopeKey);
    const createdAt = this.now();
    const invocationDeadlineAt = createdAt + FORGE_HARD_INVOCATION_CEILING_MS;
    const state: ReservationState = current.fieldsSupported ? 'PENDING' : 'MANUAL_PENDING';
    const manual = !current.fieldsSupported;

    if (!existing) {
      if (token.generation !== 0) {
        fail('RESERVATION_PREVIEW_MISMATCH');
      }
      const record: ForgeReservationRecord = {
        scopeKey,
        state,
        generation: 1,
        revision: 1,
        reference: token.reference,
        manual,
        dispatched: false,
        payloadHash: current.payloadHash,
        evidenceHash: current.evidenceHash,
        reviewHash: current.reviewHash,
        createdAt,
        invocationDeadlineAt,
      };
      const result = await this.store.createExclusive(scopeKey, record);
      if (!result.ok) {
        fail('RESERVATION_CONFLICT');
      }
      return cloneRecord(record);
    }

    if (existing.state !== 'CLOSED') {
      fail('RESERVATION_HOLD_ACTIVE');
    }
    if (token.generation !== existing.generation) {
      fail('RESERVATION_PREVIEW_MISMATCH');
    }
    if (current.evidenceHash === existing.evidenceHash || current.reviewHash === existing.reviewHash) {
      fail('RESERVATION_REOPEN_REQUIRES_FRESH_EVIDENCE');
    }

    const next: ForgeReservationRecord = {
      scopeKey,
      state,
      generation: existing.generation + 1,
      revision: existing.revision + 1,
      reference: token.reference,
      manual,
      dispatched: false,
      payloadHash: current.payloadHash,
      evidenceHash: current.evidenceHash,
      reviewHash: current.reviewHash,
      createdAt,
      invocationDeadlineAt,
    };
    const result = await this.store.conditionalSet(scopeKey, existing.revision, existing.generation, next);
    if (!result.ok) {
      fail('RESERVATION_CONFLICT');
    }
    return cloneRecord(next);
  }

  async markDispatched(
    scope: ReservationScope,
    expectedGeneration: number,
    expectedRevision: number,
    current: ReservationCheck,
  ): Promise<ForgeReservationRecord> {
    const scopeKey = canonicalScopeKey(scope);
    const currentScopeKey = this.validateCheck(current);
    if (currentScopeKey !== scopeKey || current.fieldsSupported !== true) {
      fail('RESERVATION_PREVIEW_MISMATCH');
    }
    const existing = await this.store.get(scopeKey);
    if (!existing) {
      fail('RESERVATION_NOT_FOUND');
    }
    if (existing.generation !== expectedGeneration || existing.revision !== expectedRevision) {
      fail('RESERVATION_CONFLICT');
    }
    if (existing.state !== 'PENDING' || existing.manual || existing.dispatched) {
      fail('RESERVATION_INVALID_STATE');
    }
    if (
      existing.payloadHash !== current.payloadHash ||
      existing.evidenceHash !== current.evidenceHash ||
      existing.reviewHash !== current.reviewHash
    ) {
      fail('RESERVATION_PREVIEW_MISMATCH');
    }
    if (this.now() >= existing.invocationDeadlineAt) {
      fail('RESERVATION_CEILING_EXCEEDED');
    }

    const next: ForgeReservationRecord = {
      ...existing,
      dispatched: true,
      revision: existing.revision + 1,
    };
    const result = await this.store.conditionalSet(scopeKey, expectedRevision, expectedGeneration, next);
    if (!result.ok) {
      fail('RESERVATION_CONFLICT');
    }
    return cloneRecord(next);
  }

  async recordDispatchResult(
    scope: ReservationScope,
    expectedGeneration: number,
    expectedRevision: number,
    outcome: { id: string; key: string } | 'AMBIGUOUS',
  ): Promise<ForgeReservationRecord> {
    const scopeKey = canonicalScopeKey(scope);
    const existing = await this.store.get(scopeKey);
    if (!existing) {
      fail('RESERVATION_NOT_FOUND');
    }
    if (existing.generation !== expectedGeneration || existing.revision !== expectedRevision) {
      fail('RESERVATION_CONFLICT');
    }
    if (existing.state !== 'PENDING' || existing.manual || !existing.dispatched) {
      fail('RESERVATION_INVALID_STATE');
    }

    const hasValidIssue =
      outcome !== 'AMBIGUOUS' &&
      typeof outcome === 'object' &&
      outcome !== null &&
      nonEmpty(outcome.id) &&
      nonEmpty(outcome.key);

    const next: ForgeReservationRecord = hasValidIssue
      ? {
          ...existing,
          state: 'CREATED',
          issue: { id: outcome.id.trim(), key: outcome.key.trim() },
          revision: existing.revision + 1,
        }
      : {
          ...existing,
          state: 'UNKNOWN',
          revision: existing.revision + 1,
        };

    // If conditionalSet fails or throws, the record remains PENDING (dispatched: true),
    // which is fail-closed and blocks retries until authorized admin reconciliation.
    const result = await this.store.conditionalSet(scopeKey, expectedRevision, expectedGeneration, next);
    if (!result.ok) {
      fail('RESERVATION_CONFLICT');
    }
    return cloneRecord(next);
  }

  async reconcileLink(
    admin: ReservationAdmin,
    scope: ReservationScope,
    expectedGeneration: number,
    expectedRevision: number,
    candidate: CandidateIssue,
  ): Promise<ForgeReservationRecord> {
    const scopeKey = this.validateAdmin(admin, scope);
    const existing = await this.store.get(scopeKey);
    if (!existing) {
      fail('RESERVATION_NOT_FOUND');
    }
    if (existing.generation !== expectedGeneration || existing.revision !== expectedRevision) {
      fail('RESERVATION_CONFLICT');
    }
    const linkable =
      existing.state === 'UNKNOWN' ||
      existing.state === 'MANUAL_PENDING' ||
      (existing.state === 'PENDING' && existing.dispatched);
    if (!linkable) {
      fail('RESERVATION_INVALID_STATE');
    }
    this.validateCandidate(candidate, scopeKey, existing.reference);

    const next: ForgeReservationRecord = {
      ...existing,
      state: 'CREATED',
      issue: { id: candidate.id.trim(), key: candidate.key.trim() },
      revision: existing.revision + 1,
      adminAudit: {
        actorUserId: admin.user.trim(),
        action: 'LINK',
        at: this.now(),
        note: 'Linked verified Jira issue matching reservation reference.',
      },
    };
    const result = await this.store.conditionalSet(scopeKey, expectedRevision, expectedGeneration, next);
    if (!result.ok) {
      fail('RESERVATION_CONFLICT');
    }
    return cloneRecord(next);
  }

  async reconcileRelease(
    admin: ReservationAdmin,
    scope: ReservationScope,
    expectedGeneration: number,
    expectedRevision: number,
    proof: ReleaseProof,
  ): Promise<{ released: true; scopeKey: string }> {
    const scopeKey = this.validateAdmin(admin, scope);
    const existing = await this.store.get(scopeKey);
    if (!existing) {
      fail('RESERVATION_NOT_FOUND');
    }
    if (existing.generation !== expectedGeneration || existing.revision !== expectedRevision) {
      fail('RESERVATION_CONFLICT');
    }
    if (!proof || typeof proof !== 'object' || typeof (proof as { kind?: unknown }).kind !== 'string') {
      fail('RESERVATION_INVALID_PROOF');
    }

    switch (proof.kind) {
      case 'CANCELLED_BEFORE_DISPATCH': {
        if (existing.dispatched || (existing.state !== 'PENDING' && existing.state !== 'MANUAL_PENDING')) {
          fail('RESERVATION_INVALID_PROOF');
        }
        break;
      }
      case 'REJECTED': {
        if (existing.manual || !existing.dispatched || (existing.state !== 'PENDING' && existing.state !== 'UNKNOWN')) {
          fail('RESERVATION_INVALID_PROOF');
        }
        break;
      }
      case 'ADMIN_VERIFIED_NONCREATION': {
        if (existing.state !== 'PENDING' && existing.state !== 'UNKNOWN' && existing.state !== 'MANUAL_PENDING') {
          fail('RESERVATION_INVALID_STATE');
        }
        if (this.now() < existing.invocationDeadlineAt) {
          fail('RESERVATION_CEILING_ACTIVE');
        }
        if (
          proof.adminConfirmedNoIssueInJira !== true ||
          typeof proof.note !== 'string' ||
          proof.note.trim().length < MIN_ADMIN_NOTE_LENGTH
        ) {
          fail('RESERVATION_INVALID_PROOF');
        }
        break;
      }
      default: {
        fail('RESERVATION_INVALID_PROOF');
      }
    }

    const result = await this.store.conditionalDelete(scopeKey, expectedRevision, expectedGeneration);
    if (!result.ok) {
      fail('RESERVATION_CONFLICT');
    }
    return { released: true, scopeKey };
  }

  async reconcileClose(
    admin: ReservationAdmin,
    scope: ReservationScope,
    expectedGeneration: number,
    expectedRevision: number,
    candidate: CandidateIssue & { done: boolean },
  ): Promise<ForgeReservationRecord> {
    const scopeKey = this.validateAdmin(admin, scope);
    const existing = await this.store.get(scopeKey);
    if (!existing) {
      fail('RESERVATION_NOT_FOUND');
    }
    if (existing.generation !== expectedGeneration || existing.revision !== expectedRevision) {
      fail('RESERVATION_CONFLICT');
    }
    if (existing.state !== 'CREATED' || !existing.issue) {
      fail('RESERVATION_INVALID_STATE');
    }
    this.validateCandidate(candidate, scopeKey, existing.reference);
    if (
      candidate.done !== true ||
      candidate.id.trim() !== existing.issue.id ||
      candidate.key.trim() !== existing.issue.key
    ) {
      fail('RESERVATION_INVALID_CANDIDATE');
    }

    const at = this.now();
    const next: ForgeReservationRecord = {
      ...existing,
      state: 'CLOSED',
      closedAt: at,
      revision: existing.revision + 1,
      adminAudit: {
        actorUserId: admin.user.trim(),
        action: 'CLOSE',
        at,
        note: 'Verified completed Jira issue.',
      },
    };
    const result = await this.store.conditionalSet(scopeKey, expectedRevision, expectedGeneration, next);
    if (!result.ok) {
      fail('RESERVATION_CONFLICT');
    }
    return cloneRecord(next);
  }

  async expireClosed(scope: ReservationScope): Promise<{ expired: boolean }> {
    const scopeKey = canonicalScopeKey(scope);
    const existing = await this.store.get(scopeKey);
    if (!existing || existing.state !== 'CLOSED' || existing.closedAt === undefined) {
      return { expired: false };
    }
    if (this.now() < existing.closedAt + CLOSED_RETENTION_MS) {
      return { expired: false };
    }
    const result = await this.store.conditionalDelete(scopeKey, existing.revision, existing.generation);
    return { expired: result.ok };
  }
}
