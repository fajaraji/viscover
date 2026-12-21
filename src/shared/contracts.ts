/** Shared v1 interface. Server context, authorization and decisions are never client authority. */
export const CONTRACT_VERSION = 1 as const;

export type Decision = 'INVALID_INPUT' | 'NEED_MORE' | 'NO_SIGNAL' | 'CONFLICT' | 'VERIFY_FACT' | 'NOT_FIT' | 'REVIEW' | 'COVERED' | 'READY';
export const decisionUi: Record<Decision, { label: string; action: string }> = {
  INVALID_INPUT: { label: 'Fix the input', action: 'Correct the question or input.' },
  NEED_MORE: { label: 'More answers needed', action: 'Add observations under the same conditions.' },
  NO_SIGNAL: { label: 'No signal', action: 'Review the counts and tracked competitors.' },
  CONFLICT: { label: 'Conflicting evidence', action: 'Ask the owner to resolve the discrepancy.' },
  VERIFY_FACT: { label: 'Verify the fact', action: 'Refresh the source or request a correction.' },
  NOT_FIT: { label: 'Product does not fit', action: 'Review the unmet requirement and close the check.' },
  REVIEW: { label: 'Review needed', action: 'Complete the unresolved review.' },
  COVERED: { label: 'Already covered', action: 'Close without proposing duplicate copy.' },
  READY: { label: 'Ready for brief', action: 'Review the brief and confirm before handoff.' },
};

export type SafeError = { code: string; field?: string; expectedShape?: string; message: string; recovery: string; owner?: string; effects: string; retryLimit: number; earliestRetry?: string; traceId: string; contractVersion: typeof CONTRACT_VERSION };
export type Result<T> = { ok: true; data: T } | { ok: false; error: SafeError };
export type NamedEntity = { name: string; aliases: string[] };
export type Product = { productKey: string; brand: NamedEntity; model: NamedEntity; rivals: (NamedEntity & { type: 'BRAND' | 'MODEL' })[]; market: string; locale: 'en' | 'id'; pageId?: string; topic: string; publicUrl: string };
// In imported Batch input, attemptId is an untrusted input reference; the server
// generates stored attempt IDs and returns those IDs for later review.
export type Answer = { attemptId: string; sourceObservationId?: string; status: 'completed' | 'failed' | 'refused' | 'truncated'; capturedAt: string; text: string; citations: string[] };
export type Batch = { schemaVersion: 1; kind: 'SIMULATED' | 'USER_SUPPLIED'; channel: string; modelVersion: string; question: string; market: string; locale: string; answers: Answer[] };
export type Relevance = { status: 'UNANSWERED' | 'INSUFFICIENT' | 'UNSURE' } | { status: 'SELECTED'; attemptIds: string[] };
export type Requirement = { id: string; description: string; fit: 'UNANSWERED' | 'YES' | 'NO' | 'UNSURE'; reason: string };
export type PageReview = { status: 'UNANSWERED' } | { status: 'PRESENT' | 'MISSING' | 'CONFLICTING' | 'UNSURE'; text: string; capturedAt: string; overrideReason?: string };
export type Review = { schemaVersion: 1; sourceVersion?: string; factHash?: string; relevance: Relevance; requirements: Requirement[]; page: PageReview };
export type RunState = 'QUEUED' | 'RUNNING' | 'COMPLETE' | 'PARTIAL' | 'FAILED';
export type Capabilities = { canRead: boolean; canCreate: boolean; canReconcile: boolean; confluenceAvailable: boolean; handoffEnabled: boolean; guidance: string[] };
export type RunView = { runId: string; revision: number; state: RunState; counts: Record<string, number>; attempts: Answer[]; skipped: { attemptId: string; reason: string }[]; missIds: string[]; decision: Decision; reason: string; availableActions: string[] };
export type ProductRecord = { productId: string; revision: number; profile: Product };
export type RunSummary = { runId: string; revision: number; state: RunState; decision: Decision; expiresAt: string };
// Cursors are opaque and scoped to the authorized caller and query; absence means no next page.
export type Page<T> = { items: T[]; cursor?: string };
export type SaveProductInput = { profile: Product } & ({ id?: never; revision?: never } | { id: string; revision: number });
export type Handoff = { state: 'PENDING' | 'UNKNOWN' | 'CREATED' | 'MANUAL_PENDING' | 'CLOSED'; reference: string; generation: number; issueUrl?: string; allowedActions: string[] };
export type PreviewInput = { runId: string; reviewHash: string; typeId: string; summary: string; templateId: string };
// revision is the expected product revision, checked by the server before starting.
export type StartRunInput = { productId: string; revision: number; question: string; clientRequestId: string } & (
  | { source: 'SAMPLE' }
  | { source: 'IMPORT'; inputMethod: 'JSON'; batch: Batch; independentRepeatIds: string[] }
  | { source: 'IMPORT'; inputMethod: 'CARDS'; batch: Batch; sameQuestionConfirmed: true; rightsConfirmed: true; independentRepeatIds: string[] }
);
// Resolver responses use Result<Operations[K]['output']>; outputs below describe successful data.
export type Operations = {
  getCapabilities: { input: Record<string, never>; output: Capabilities };
  saveProduct: { input: SaveProductInput; output: { productId: string; revision: number; warnings: string[] } };
  listProducts: { input: { cursor?: string }; output: Page<ProductRecord> };
  getProduct: { input: { productId: string }; output: ProductRecord };
  deleteProduct: { input: { productId: string; expectedRevision: number }; output: { deleted: boolean } };
  startRun: { input: StartRunInput; output: { runId: string; state: RunState; expectedCount: number; sourceLabel: string } };
  getRun: { input: { runId: string }; output: RunView };
  getEvidence: { input: { runId: string }; output: { access: 'DENIED' } | { access: 'ALLOWED'; sourceVersion?: string; factHash?: string; approvedRow?: unknown; pageUrl?: string } };
  reviewRun: { input: { runId: string; expectedRevision: number; review: Review }; output: { decision: Decision; reason: string; reviewHash: string; revision: number } };
  previewBrief: { input: PreviewInput; output: { preview: unknown; availableTypes: string[]; audience: string; previewHash: string } };
  createIssue: { input: PreviewInput & { previewHash: string; consent: true }; output: Handoff };
  reserveManualHandoff: { input: PreviewInput & { previewHash: string; consent: true }; output: Handoff };
  reconcileHandoff: { input: { reference: string; expectedGeneration: number; candidateKey?: string; outcome?: string }; output: Handoff };
  reviewUpdate: { input: { runId: string; expectedRevision: number; publicText: string; capturedAt: string; coverage: 'PRESENT' | 'MISSING' | 'CONFLICTING' | 'UNSURE'; coverageReason: string }; output: { pageStatus: string; reviewedAt: string; nextAction: string } };
  listRuns: { input: { cursor?: string }; output: Page<RunSummary> };
  deleteRun: { input: { runId: string; expectedRevision: number }; output: { deleted: boolean } };
};
