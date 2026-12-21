import { createHash } from 'node:crypto';
import type {
  Batch,
  Capabilities,
  Handoff,
  Operations,
  PageReview,
  Product,
  Relevance,
  Requirement,
  Result,
  Review,
  RunView,
} from '../../shared/contracts.ts';
import { CONTRACT_VERSION } from '../../shared/contracts.ts';
import { prepareImportedRun, validateProduct } from '../../shared/gd03-input.ts';
import { countMentions, deriveAliasAnalysis } from '../../domain/mentions.ts';
import { decide, emptyReview, type Evidence } from '../../domain/decision.ts';
import { sampleFact, type FactPage } from '../../domain/facts.ts';
import { buildBrief, reviewUpdate as reviewUpdateDomain } from '../../domain/brief.ts';
import { samples } from '../../ui/gd03-samples.ts';
import { rethrowConsentRequired } from '../gd02/consent.ts';
import type { IntegrationPort } from '../gd02/integration.ts';
import { fetchApprovedFact, hashFact } from '../gd06/confluence.ts';
import { adf, computePreviewHash, previewIssue } from '../gd08/preview.ts';
import type { Check, LocalReservations } from '../gd10/model.ts';
import type { LocalPrivateStore, Scope } from './local-store.ts';
import { authorizeTrustedScope } from './trusted-scope.ts';

type Operation = keyof Operations;
type Body = Record<string, unknown>;
type PreviewRecord = {
  previewHash: string;
  reviewHash: string;
  typeId: string;
  summary: string;
  templateId: 'FAQ' | 'VERBATIM';
  generation: number;
  payload: string;
  preview: unknown;
};
type Metadata = {
  header: Omit<Batch, 'answers'>;
  sample: boolean;
  review?: Review;
  reviewHash?: string;
  reviewSourceVersion?: string;
  reviewFactHash?: string;
  confirmedRequirementIds?: string[];
  preview?: PreviewRecord;
  latestPage?: PageReview;
  lastPageUpdate?: { pageStatus: string; reviewedAt: string; nextAction: string };
};

export type HandoffCandidate = {
  id: string;
  key: string;
  url?: string;
  scope: {
    installation: string;
    project: string;
    productKey: string;
    market: string;
    topic: string;
    page: string;
    simulated: boolean;
  };
  reference: string;
  visible: boolean;
  done: boolean;
};

export type HandoffHarness = {
  reservations: LocalReservations;
  dispatchIssue: (req: { reference: string; generation: number; payload: unknown }) =>
    Promise<{ id: string; key: string; url?: string } | 'AMBIGUOUS' | 'REJECTED'>;
  lookupIssue: (req: { reference: string; candidateKey?: string }) => Promise<HandoffCandidate | null>;
  isAdmin: (projectId: string) => Promise<boolean>;
  canCreate?: (projectId: string) => Promise<boolean>;
};

export type LocalRunServiceOptions = {
  confluence?: {
    readPage: (pageId: string) => Promise<FactPage | null>;
    trustedOrigin?: string;
    asOf?: string;
  };
  integration?: IntegrationPort;
  handoff?: HandoffHarness;
  canCreate?: (projectId: string) => Promise<boolean>;
  isAdmin?: (projectId: string) => Promise<boolean>;
  now?: () => number;
};

type StoredHandoff = {
  receipt: ReturnType<LocalReservations['claim']>;
  scope: Scope;
  runId: string;
  reservationKey: string;
  check: Check;
  product: Product;
  sample: boolean;
  issue?: { id: string; key: string; url?: string };
};

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');

function requireInput(valid: unknown): asserts valid {
  if (!valid) throw new Error('INVALID_INPUT');
}
function text(v: unknown): v is string { return typeof v === 'string' && !!v.trim(); }
function revision(v: unknown): v is number { return Number.isSafeInteger(v) && Number(v) > 0; }
function body(v: unknown): asserts v is Body {
  requireInput(v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype);
}
function keys(v: Body, allowed: string[]) {
  requireInput(Object.keys(v).every(key => allowed.includes(key)));
}
function parseProfile(value: unknown) {
  body(value);
  keys(value, ['productKey', 'brand', 'model', 'rivals', 'market', 'locale', 'pageId', 'topic', 'publicUrl']);
  requireInput(text(value.market) && text(value.publicUrl) && Array.isArray(value.rivals) &&
    (value.pageId === undefined || (text(value.pageId) && /^[1-9]\d*$/.test(value.pageId))));
  for (const [index, item] of [value.brand, value.model, ...value.rivals].entries()) {
    body(item);
    keys(item, index >= 2 ? ['name', 'aliases', 'type'] : ['name', 'aliases']);
    requireInput(text(item.name) && Array.isArray(item.aliases) && item.aliases.every(text));
  }
  const result = validateProduct(value as Product);
  requireInput(result.ok);
  return result.value;
}

function parseReview(value: unknown): Review {
  body(value);
  keys(value, ['schemaVersion', 'sourceVersion', 'factHash', 'relevance', 'requirements', 'page']);
  requireInput(value.schemaVersion === 1);
  if (value.sourceVersion !== undefined) requireInput(typeof value.sourceVersion === 'string');
  if (value.factHash !== undefined) requireInput(typeof value.factHash === 'string');

  body(value.relevance);
  let relevance: Relevance;
  if (value.relevance.status === 'SELECTED') {
    keys(value.relevance, ['status', 'attemptIds']);
    requireInput(Array.isArray(value.relevance.attemptIds) && value.relevance.attemptIds.every(text));
    requireInput(new Set(value.relevance.attemptIds).size === value.relevance.attemptIds.length);
    relevance = { status: 'SELECTED', attemptIds: [...value.relevance.attemptIds] };
  } else {
    keys(value.relevance, ['status']);
    requireInput(value.relevance.status === 'UNANSWERED' || value.relevance.status === 'INSUFFICIENT' || value.relevance.status === 'UNSURE');
    relevance = { status: value.relevance.status };
  }

  requireInput(Array.isArray(value.requirements));
  const requirements: Requirement[] = value.requirements.map(item => {
    body(item);
    keys(item, ['id', 'description', 'fit', 'reason']);
    requireInput(text(item.id) && typeof item.description === 'string' &&
      (item.fit === 'UNANSWERED' || item.fit === 'YES' || item.fit === 'NO' || item.fit === 'UNSURE') &&
      typeof item.reason === 'string');
    return { id: item.id, description: item.description, fit: item.fit, reason: item.reason };
  });

  body(value.page);
  let page: PageReview;
  if (value.page.status === 'UNANSWERED') {
    keys(value.page, ['status']);
    page = { status: 'UNANSWERED' };
  } else {
    keys(value.page, ['status', 'text', 'capturedAt', 'overrideReason']);
    requireInput(
      (value.page.status === 'PRESENT' || value.page.status === 'MISSING' ||
        value.page.status === 'CONFLICTING' || value.page.status === 'UNSURE') &&
      typeof value.page.text === 'string' &&
      typeof value.page.capturedAt === 'string' &&
      (value.page.overrideReason === undefined || typeof value.page.overrideReason === 'string'),
    );
    page = value.page.overrideReason !== undefined
      ? { status: value.page.status, text: value.page.text, capturedAt: value.page.capturedAt, overrideReason: value.page.overrideReason }
      : { status: value.page.status, text: value.page.text, capturedAt: value.page.capturedAt };
  }

  const parsed: Review = { schemaVersion: 1, relevance, requirements, page };
  if (value.sourceVersion !== undefined) parsed.sourceVersion = value.sourceVersion;
  if (value.factHash !== undefined) parsed.factHash = value.factHash;
  return parsed;
}

function reservationScopeKey(scope: Scope, product: Product, simulated: boolean): string {
  return JSON.stringify([scope.installationId, scope.projectId, product.productKey, product.market, product.topic, product.publicUrl, simulated]);
}

const errorRecovery: Record<string, { recovery: string; effects: string }> = {
  ACCESS_DENIED: { recovery: 'Check project access and reopen the app.', effects: 'Live writes are disabled.' },
  NOT_FOUND: { recovery: 'Refresh history or choose a current product.', effects: 'Live writes are disabled.' },
  INVALID_INPUT: { recovery: 'Correct the product or batch using the template.', effects: 'Live writes are disabled.' },
  INVALID_CURSOR: { recovery: 'Reopen history to start a fresh page.', effects: 'Live writes are disabled.' },
  STALE_REVISION: { recovery: 'Refresh the current revision before editing.', effects: 'Live writes are disabled.' },
  INCOMPLETE_RUN: { recovery: 'The check is incomplete. Refresh history.', effects: 'Live writes are disabled.' },
  HANDOFF_DISABLED: { recovery: 'Live handoffs remain disabled until storage atomicity is proven.', effects: 'No remote write attempted.' },
  WRITE_UNKNOWN: { recovery: 'An earlier write has an uncertain outcome. Ask a project administrator to reconcile it.', effects: 'No duplicate write attempted.' },
  HANDOFF_CONFLICT: { recovery: 'An active or prior reservation already exists for this scope.', effects: 'No duplicate write attempted.' },
  UNAVAILABLE: { recovery: 'Refresh Jira permissions and issue fields before previewing.', effects: 'No remote write attempted.' },
};

// Local-only facade. All calls reauthorize before touching scoped data. Never register on Forge.
export class LocalRunService {
  private readonly store: LocalPrivateStore;
  private readonly canBrowse: (projectId: string) => Promise<boolean>;
  private readonly limit: number;
  private readonly options: LocalRunServiceOptions;
  private readonly metadata = new Map<string, Metadata>();
  private readonly handoffs = new Map<string, StoredHandoff>();

  constructor(
    store: LocalPrivateStore,
    canBrowse: (projectId: string) => Promise<boolean>,
    limit = 20,
    options: LocalRunServiceOptions = {},
  ) {
    this.store = store;
    this.canBrowse = canBrowse;
    this.limit = limit;
    this.options = options;
  }

  private now(): number {
    return this.options.now ? this.options.now() : Date.now();
  }

  private eraseMetadata(id: string): void {
    this.metadata.delete(id);
  }

  async invoke<K extends Operation>(
    context: unknown,
    app: unknown,
    operation: K,
    input: unknown,
  ): Promise<Result<Operations[K]['output']>> {
    let authorized = false;
    try {
      const scope = await authorizeTrustedScope(context, app, this.canBrowse);
      authorized = true;
      const request = structuredClone(input);
      body(request);
      this.store.cleanup(scope, id => this.eraseMetadata(id));
      const data = await this.execute(scope, context, app, operation, request);
      return { ok: true, data: data as Operations[K]['output'] };
    } catch (error) {
      rethrowConsentRequired(error);
      const code = !authorized
        ? 'ACCESS_DENIED'
        : error instanceof Error && Object.hasOwn(errorRecovery, error.message)
          ? error.message
          : 'INVALID_INPUT';
      const detail = errorRecovery[code];
      return {
        ok: false,
        error: {
          code,
          message: 'Check unavailable.',
          recovery: detail.recovery,
          effects: detail.effects,
          retryLimit: 0,
          traceId: crypto.randomUUID(),
          contractVersion: CONTRACT_VERSION,
        },
      };
    }
  }

  /** CE-8: Derive an immutable child run with updated aliases and empty review. */
  async deriveAliasRun(
    context: unknown,
    app: unknown,
    input: unknown,
  ): Promise<Result<{ runId: string; parentId: string; expiresAt: string; counts: Record<string, number>; missIds: string[] }>> {
    let authorized = false;
    try {
      const scope = await authorizeTrustedScope(context, app, this.canBrowse);
      authorized = true;
      const request = structuredClone(input);
      body(request);
      keys(request, ['runId', 'product']);
      requireInput(text(request.runId));
      const { product } = parseProfile(request.product);
      this.store.cleanup(scope, id => this.eraseMetadata(id));
      const parent = this.store.getRun(scope, request.runId);
      const parentMeta = this.metadata.get(parent.id);
      if (!parentMeta) throw new Error('INCOMPLETE_RUN');
      const derived = deriveAliasAnalysis(
        {
          runId: parent.id,
          product: parent.product.profile,
          batch: { ...parentMeta.header, answers: parent.attempts },
          expiresAt: new Date(parent.expiresAt).toISOString(),
          independentRepeatIds: parent.independentRepeatIds,
        },
        product,
        this.now(),
      );
      const childId = this.store.startDerivedRun(scope, parent.id, product);
      this.metadata.set(childId, { header: structuredClone(parentMeta.header), sample: parentMeta.sample });
      return {
        ok: true,
        data: {
          runId: childId,
          parentId: parent.id,
          expiresAt: derived.expiresAt,
          counts: { ...derived.analysis.counts },
          missIds: [...derived.analysis.missIds],
        },
      };
    } catch (error) {
      rethrowConsentRequired(error);
      const code = !authorized
        ? 'ACCESS_DENIED'
        : error instanceof Error && Object.hasOwn(errorRecovery, error.message)
          ? error.message
          : 'INVALID_INPUT';
      const detail = errorRecovery[code];
      return {
        ok: false,
        error: {
          code,
          message: 'Check unavailable.',
          recovery: detail.recovery,
          effects: detail.effects,
          retryLimit: 0,
          traceId: crypto.randomUUID(),
          contractVersion: CONTRACT_VERSION,
        },
      };
    }
  }

  private product(scope: Scope, id: unknown) {
    requireInput(text(id));
    const row = this.store.productsFor(scope).find(item => item.id === id);
    if (!row) throw new Error('NOT_FOUND');
    return { productId: row.id, revision: row.revision, profile: row.profile };
  }

  private async resolveEvidence(
    product: Product,
    sample: boolean,
  ): Promise<{ output: Operations['getEvidence']['output']; evidence: Evidence }> {
    const asOf = this.options.confluence?.asOf ?? new Date(this.now()).toISOString().slice(0, 10);
    if (sample) {
      const fact = sampleFact(product, asOf);
      const factHash = fact.row && fact.version !== undefined ? hashFact(fact.row, fact.version) : undefined;
      const sourceVersion = fact.version !== undefined ? String(fact.version) : undefined;
      const evidence: Evidence = fact.row
        ? { status: 'VERIFIED', statement: fact.row.statement, terms: fact.row.terms, version: sourceVersion, factHash }
        : { status: fact.status === 'CONFLICT' ? 'CONFLICT' : 'VERIFY_FACT', reason: fact.reason };
      return {
        output: { access: 'ALLOWED', sourceVersion, factHash, approvedRow: fact.row, pageUrl: product.publicUrl },
        evidence,
      };
    }

    if (!this.options.confluence) {
      return {
        output: { access: 'ALLOWED', pageUrl: product.publicUrl },
        evidence: { status: 'VERIFY_FACT', reason: 'Connect a current approved source.' },
      };
    }

    const fetched = await fetchApprovedFact(product, this.options.confluence.readPage, {
      trustedOrigin: this.options.confluence.trustedOrigin,
      asOf,
    });
    if (fetched.access === 'DENIED') {
      return { output: { access: 'DENIED' }, evidence: { status: 'DENIED' } };
    }
    const { factResult } = fetched;
    const evidence: Evidence = factResult.row
      ? {
          status: 'VERIFIED',
          statement: factResult.row.statement,
          terms: factResult.row.terms,
          version: fetched.sourceVersion,
          factHash: fetched.factHash,
        }
      : {
          status: factResult.status === 'CONFLICT' ? 'CONFLICT' : 'VERIFY_FACT',
          reason: factResult.reason,
        };
    return {
      output: {
        access: 'ALLOWED',
        sourceVersion: fetched.sourceVersion,
        factHash: fetched.factHash,
        approvedRow: fetched.approvedRow,
        pageUrl: fetched.pageUrl,
      },
      evidence,
    };
  }

  private async execute(
    scope: Scope,
    context: unknown,
    app: unknown,
    operation: Operation,
    input: Body,
  ): Promise<Operations[Operation]['output']> {
    switch (operation) {
      case 'getCapabilities': {
        keys(input, []);
        const canCreateCheck = this.options.handoff?.canCreate ?? this.options.canCreate;
        const isAdminCheck = this.options.handoff?.isAdmin ?? this.options.isAdmin;
        const canCreate = canCreateCheck ? (await canCreateCheck(scope.projectId)) === true : false;
        const canReconcile = isAdminCheck ? (await isAdminCheck(scope.projectId)) === true : false;
        const handoffEnabled = Boolean(this.options.handoff);
        const guidance = handoffEnabled
          ? ['Local test handoff harness enabled. Never register on Forge.']
          : ['Live handoffs remain disabled until storage atomicity is proven.'];
        const caps: Capabilities = {
          canRead: true,
          canCreate,
          canReconcile,
          confluenceAvailable: Boolean(this.options.confluence),
          handoffEnabled,
          guidance,
        };
        return caps;
      }
      case 'saveProduct': {
        keys(input, ['profile', 'id', 'revision']);
        const { product, warnings } = parseProfile(input.profile);
        let expected;
        if ('id' in input || 'revision' in input) {
          requireInput(text(input.id) && revision(input.revision));
          expected = { id: input.id, revision: input.revision };
        }
        const saved = this.store.saveProduct(scope, product, expected);
        return { productId: saved.id, revision: saved.revision, warnings };
      }
      case 'listProducts': {
        keys(input, ['cursor']);
        requireInput(input.cursor === undefined || text(input.cursor));
        const { items, cursor } = this.store.listProducts(scope, this.limit, input.cursor);
        return {
          cursor,
          items: items.map(row => ({ productId: row.id, revision: row.revision, profile: row.profile })),
        };
      }
      case 'getProduct':
        keys(input, ['productId']);
        return this.product(scope, input.productId);
      case 'deleteProduct':
        keys(input, ['productId', 'expectedRevision']);
        requireInput(text(input.productId) && revision(input.expectedRevision));
        this.store.deleteProduct(scope, input.productId, input.expectedRevision);
        return { deleted: true };
      case 'startRun':
        return this.start(scope, input);
      case 'getRun':
        keys(input, ['runId']);
        requireInput(text(input.runId));
        return this.view(scope, input.runId);
      case 'getEvidence': {
        keys(input, ['runId']);
        requireInput(text(input.runId));
        const row = this.store.getRun(scope, input.runId);
        const meta = this.metadata.get(input.runId);
        if (!meta) throw new Error('INCOMPLETE_RUN');
        return (await this.resolveEvidence(row.product.profile, meta.sample)).output;
      }
      case 'reviewRun':
        return this.review(scope, input);
      case 'previewBrief':
        return this.preview(scope, context, app, input);
      case 'createIssue':
        return this.handoffWrite(scope, input, true);
      case 'reserveManualHandoff':
        return this.handoffWrite(scope, input, false);
      case 'reconcileHandoff':
        return this.reconcile(scope, input);
      case 'reviewUpdate':
        return this.pageUpdate(scope, input);
      case 'listRuns': {
        keys(input, ['cursor']);
        requireInput(input.cursor === undefined || text(input.cursor));
        const { items, cursor } = this.store.listRuns(scope, this.limit, input.cursor);
        const summaries = [];
        for (const row of items) {
          const v = await this.view(scope, row.id);
          summaries.push({
            runId: row.id,
            revision: row.revision,
            state: row.state,
            decision: v.decision,
            expiresAt: new Date(row.expiresAt).toISOString(),
          });
        }
        return { cursor, items: summaries };
      }
      case 'deleteRun': {
        keys(input, ['runId', 'expectedRevision']);
        requireInput(text(input.runId) && revision(input.expectedRevision));
        const row = this.store.getRun(scope, input.runId);
        const meta = this.metadata.get(input.runId);
        this.store.deleteRun(scope, input.runId, input.expectedRevision, () => this.eraseMetadata(input.runId as string));
        if (this.options.handoff && meta) {
          this.options.handoff.reservations.invalidate({
            installation: scope.installationId,
            project: scope.projectId,
            productKey: row.product.profile.productKey,
            market: row.product.profile.market,
            topic: row.product.profile.topic,
            page: row.product.profile.publicUrl,
            simulated: meta.sample,
          });
        }
        return { deleted: true };
      }
      default:
        throw new Error('INVALID_INPUT');
    }
  }

  private start(scope: Scope, input: Body): Operations['startRun']['output'] {
    const common = ['question', 'productId', 'source', 'revision', 'clientRequestId'];
    requireInput(text(input.question) && text(input.clientRequestId) && text(input.productId) && revision(input.revision));
    const current = this.product(scope, input.productId);
    if (current.revision !== input.revision) throw new Error('STALE_REVISION');
    const { product } = parseProfile(current.profile);
    let batch: Batch;
    let repeats: string[] = [];
    const sample = input.source === 'SAMPLE';
    if (sample) {
      keys(input, common);
      const match = samples.find(s =>
        s.product.productKey === product.productKey &&
        s.batch.question === input.question &&
        s.product.market === product.market &&
        s.product.locale === product.locale &&
        s.product.topic === product.topic &&
        s.product.model.name === product.model.name &&
        s.product.publicUrl === product.publicUrl);
      requireInput(match);
      batch = structuredClone(match.batch);
    } else {
      requireInput(input.source === 'IMPORT' && (input.inputMethod === 'JSON' || input.inputMethod === 'CARDS'));
      const cards = input.inputMethod === 'CARDS';
      keys(input, [...common, 'batch', 'inputMethod', 'independentRepeatIds', ...(cards ? ['rightsConfirmed', 'sameQuestionConfirmed'] : [])]);
      requireInput(Array.isArray(input.independentRepeatIds) && input.independentRepeatIds.every(text));
      body(input.batch);
      if (cards) requireInput(input.batch.kind === 'USER_SUPPLIED');
      const prepared = prepareImportedRun({
        product,
        productId: input.productId,
        revision: input.revision,
        question: input.question,
        clientRequestId: input.clientRequestId,
        inputMethod: input.inputMethod,
        batch: input.batch as Batch,
        independentRepeatIds: input.independentRepeatIds,
        rightsConfirmed: input.rightsConfirmed === true,
        sameQuestionConfirmed: input.sameQuestionConfirmed === true,
      });
      requireInput(prepared.ok);
      batch = prepared.value.batch;
      repeats = prepared.value.independentRepeatIds;
    }
    const { answers, ...header } = batch;
    requireInput(new Set(answers.map(a => a.sourceObservationId ?? a.attemptId)).size === answers.length);
    const analysis = countMentions(product, batch, repeats);
    const state = !analysis.validIds.length ? 'FAILED' : analysis.skipped.length ? 'PARTIAL' : 'COMPLETE';
    const runId = this.store.startRun(scope, current.productId, current.revision, batch.question, answers, repeats);
    this.metadata.set(runId, { header, sample });
    this.store.setStatus(scope, runId, 1, state);
    return { runId, state, expectedCount: answers.length, sourceLabel: batch.kind === 'SIMULATED' ? 'Simulated' : 'User supplied' };
  }

  private async view(scope: Scope, runId: string): Promise<RunView> {
    const row = this.store.getRun(scope, runId);
    const meta = this.metadata.get(runId);
    if (!meta) throw new Error('INCOMPLETE_RUN');
    const analysis = countMentions(row.product.profile, { ...meta.header, answers: row.attempts }, row.independentRepeatIds);
    const { evidence } = await this.resolveEvidence(row.product.profile, meta.sample);
    const activeReview = meta.review ?? emptyReview();
    const outcome = decide({
      ...analysis,
      review: activeReview,
      evidence,
      requirementIds: meta.confirmedRequirementIds,
    });
    const availableActions = outcome.decision === 'READY'
      ? ['PREVIEW_BRIEF']
      : outcome.decision === 'REVIEW'
        ? ['REVIEW']
        : outcome.decision === 'COVERED'
          ? ['REVIEW_UPDATE']
          : [];
    return {
      runId,
      revision: row.revision,
      state: row.state,
      attempts: row.attempts,
      counts: analysis.counts,
      skipped: analysis.skipped,
      missIds: analysis.missIds,
      ...outcome,
      availableActions,
    };
  }

  private async review(scope: Scope, input: Body): Promise<Operations['reviewRun']['output']> {
    keys(input, ['runId', 'expectedRevision', 'review']);
    requireInput(text(input.runId) && revision(input.expectedRevision));
    const parsedReview = parseReview(input.review);
    const row = this.store.getRun(scope, input.runId);
    const meta = this.metadata.get(input.runId);
    if (!meta) throw new Error('INCOMPLETE_RUN');
    if (row.revision !== input.expectedRevision) throw new Error('STALE_REVISION');

    const reqIds = parsedReview.requirements.map(r => r.id);
    if (new Set(reqIds).size !== reqIds.length) throw new Error('INVALID_INPUT');
    if (meta.confirmedRequirementIds && reqIds.some(id => !meta.confirmedRequirementIds!.includes(id))) {
      throw new Error('INVALID_INPUT');
    }

    const { evidence } = await this.resolveEvidence(row.product.profile, meta.sample);
    if (evidence.status === 'DENIED') throw new Error('ACCESS_DENIED');

    const analysis = countMentions(row.product.profile, { ...meta.header, answers: row.attempts }, row.independentRepeatIds);
    const outcome = decide({
      ...analysis,
      review: parsedReview,
      evidence,
      requirementIds: meta.confirmedRequirementIds,
    });
    if (outcome.decision === 'INVALID_INPUT') throw new Error('INVALID_INPUT');

    const pageTextHash = sha256(parsedReview.page.status === 'UNANSWERED' ? '' : parsedReview.page.text);
    const reviewHash = sha256(JSON.stringify([
      evidence.version ?? '',
      evidence.factHash ?? '',
      pageTextHash,
      parsedReview,
      row.attemptIds,
    ]));

    const nextRevision = this.store.bumpRunRevision(scope, input.runId, input.expectedRevision);
    meta.review = structuredClone(parsedReview);
    meta.reviewHash = reviewHash;
    meta.reviewSourceVersion = evidence.version;
    meta.reviewFactHash = evidence.factHash;
    meta.preview = undefined;
    if (
      !meta.confirmedRequirementIds &&
      parsedReview.requirements.length > 0 &&
      (outcome.decision === 'READY' || outcome.decision === 'COVERED' || outcome.decision === 'NOT_FIT')
    ) {
      meta.confirmedRequirementIds = [...reqIds];
    }

    return { decision: outcome.decision, reason: outcome.reason, reviewHash, revision: nextRevision };
  }

  private async preview(
    scope: Scope,
    context: unknown,
    app: unknown,
    input: Body,
  ): Promise<Operations['previewBrief']['output']> {
    keys(input, ['runId', 'reviewHash', 'typeId', 'summary', 'templateId']);
    requireInput(
      text(input.runId) &&
      text(input.reviewHash) &&
      text(input.typeId) &&
      text(input.summary) &&
      (input.templateId === 'FAQ' || input.templateId === 'VERBATIM'),
    );
    const row = this.store.getRun(scope, input.runId);
    const meta = this.metadata.get(input.runId);
    if (!meta) throw new Error('INCOMPLETE_RUN');
    if (!meta.review || !meta.reviewHash || meta.reviewHash !== input.reviewHash) {
      throw new Error('STALE_REVISION');
    }

    const { evidence } = await this.resolveEvidence(row.product.profile, meta.sample);
    if (evidence.status === 'DENIED') throw new Error('ACCESS_DENIED');

    const analysis = countMentions(row.product.profile, { ...meta.header, answers: row.attempts }, row.independentRepeatIds);
    const decisionInput = {
      product: row.product.profile,
      batch: { ...meta.header, answers: row.attempts },
      ...analysis,
      review: meta.review,
      evidence,
      requirementIds: meta.confirmedRequirementIds,
    };
    if (decide(decisionInput).decision !== 'READY') throw new Error('INVALID_INPUT');

    const resKey = reservationScopeKey(scope, row.product.profile, meta.sample);
    let generation = 0;
    for (const h of this.handoffs.values()) {
      if (h.reservationKey === resKey && h.receipt.generation > generation) {
        generation = h.receipt.generation;
      }
    }

    let preview: unknown;
    let availableTypes: string[];
    let audience: string;
    let previewHash: string;

    if (this.options.integration) {
      const result = await previewIssue(
        context,
        app,
        this.options.integration,
        input.typeId,
        async () => ({ ...decisionInput, summary: input.summary as string, template: input.templateId as 'FAQ' | 'VERBATIM' }),
        8000,
        { reviewHash: meta.reviewHash, generation },
      );
      if (result.status === 'DENIED') throw new Error('ACCESS_DENIED');
      if (result.status === 'UNSUPPORTED') throw new Error('INVALID_INPUT');
      if (result.status === 'UNAVAILABLE') throw new Error('UNAVAILABLE');
      preview = result.preview;
      availableTypes = [...result.availableTypes];
      audience = result.audience;
      previewHash = result.previewHash;
    } else {
      const canCreateCheck = this.options.handoff?.canCreate ?? this.options.canCreate;
      if (canCreateCheck && (await canCreateCheck(scope.projectId)) !== true) {
        throw new Error('ACCESS_DENIED');
      }
      const brief = buildBrief({ ...decisionInput, summary: input.summary, template: input.templateId });
      preview = {
        project: { id: scope.projectId },
        issuetype: { id: input.typeId },
        summary: brief.summary,
        description: adf(brief.fields),
      };
      previewHash = computePreviewHash({ reviewHash: meta.reviewHash, generation }, preview);
      availableTypes = [input.typeId];
      audience = 'People with access to the Jira issue can read the approved wording even if source access changes.';
    }

    meta.preview = {
      previewHash,
      reviewHash: meta.reviewHash,
      typeId: input.typeId,
      summary: input.summary,
      templateId: input.templateId,
      generation,
      payload: JSON.stringify(preview),
      preview,
    };

    return { preview, availableTypes, audience, previewHash };
  }

  private async handoffWrite(scope: Scope, input: Body, auto: boolean): Promise<Handoff> {
    if (!this.options.handoff) throw new Error('HANDOFF_DISABLED');
    const handoff = this.options.handoff;

    keys(input, ['runId', 'reviewHash', 'typeId', 'summary', 'templateId', 'previewHash', 'consent']);
    requireInput(
      text(input.runId) &&
      text(input.reviewHash) &&
      text(input.typeId) &&
      text(input.summary) &&
      (input.templateId === 'FAQ' || input.templateId === 'VERBATIM') &&
      text(input.previewHash) &&
      input.consent === true,
    );

    const canCreateCheck = handoff.canCreate ?? this.options.canCreate;
    if (canCreateCheck && (await canCreateCheck(scope.projectId)) !== true) {
      throw new Error('ACCESS_DENIED');
    }

    const row = this.store.getRun(scope, input.runId);
    const meta = this.metadata.get(input.runId);
    if (!meta) throw new Error('INCOMPLETE_RUN');
    const saved = meta.preview;
    if (
      !saved ||
      saved.previewHash !== input.previewHash ||
      saved.reviewHash !== input.reviewHash ||
      saved.typeId !== input.typeId ||
      saved.summary !== input.summary ||
      saved.templateId !== input.templateId ||
      meta.reviewHash !== input.reviewHash
    ) {
      throw new Error('STALE_REVISION');
    }

    const { evidence } = await this.resolveEvidence(row.product.profile, meta.sample);
    if (evidence.status === 'DENIED') throw new Error('ACCESS_DENIED');
    if (
      evidence.status !== 'VERIFIED' ||
      evidence.version !== meta.reviewSourceVersion ||
      evidence.factHash !== meta.reviewFactHash
    ) {
      throw new Error('STALE_REVISION');
    }

    const analysis = countMentions(row.product.profile, { ...meta.header, answers: row.attempts }, row.independentRepeatIds);
    if (
      decide({
        ...analysis,
        review: meta.review ?? emptyReview(),
        evidence,
        requirementIds: meta.confirmedRequirementIds,
      }).decision !== 'READY'
    ) {
      throw new Error('STALE_REVISION');
    }

    const resKey = reservationScopeKey(scope, row.product.profile, meta.sample);
    for (const entry of this.handoffs.values()) {
      if (entry.reservationKey === resKey && entry.receipt.state === 'UNKNOWN') {
        throw new Error('WRITE_UNKNOWN');
      }
    }

    const check: Check = {
      installation: scope.installationId,
      project: scope.projectId,
      productKey: row.product.profile.productKey,
      market: row.product.profile.market,
      topic: row.product.profile.topic,
      page: row.product.profile.publicUrl,
      simulated: meta.sample,
      user: scope.userId,
      run: row.id,
      expiresAt: row.expiresAt,
      evidence: evidence.factHash ?? evidence.version ?? '',
      review: saved.reviewHash,
      payload: saved.payload,
      fieldsSupported: auto,
      ready: true,
      browse: true,
      create: true,
      sourceAccess: true,
    };

    let dispatched: ReturnType<LocalReservations['claim']>;
    try {
      const token = handoff.reservations.preview(check);
      const claimed = handoff.reservations.claim(token, check, true);
      dispatched = handoff.reservations.dispatch(claimed, check);
    } catch {
      for (const entry of this.handoffs.values()) {
        if (entry.reservationKey === resKey && entry.receipt.state === 'UNKNOWN') {
          throw new Error('WRITE_UNKNOWN');
        }
      }
      throw new Error('HANDOFF_CONFLICT');
    }

    const entry: StoredHandoff = {
      receipt: dispatched,
      scope,
      runId: row.id,
      reservationKey: resKey,
      check,
      product: structuredClone(row.product.profile),
      sample: meta.sample,
    };
    this.handoffs.set(dispatched.reference, entry);

    if (!auto) {
      return {
        state: 'MANUAL_PENDING',
        reference: dispatched.reference,
        generation: dispatched.generation,
        allowedActions: ['RECONCILE'],
      };
    }

    try {
      const result = await handoff.dispatchIssue({
        reference: dispatched.reference,
        generation: dispatched.generation,
        payload: saved.preview,
      });
      if (result === 'AMBIGUOUS' || result === 'REJECTED' || !result.id || !result.key) {
        const unknown = handoff.reservations.finish(dispatched, 'AMBIGUOUS');
        entry.receipt = unknown;
        return {
          state: 'UNKNOWN',
          reference: unknown.reference,
          generation: unknown.generation,
          allowedActions: ['RECONCILE'],
        };
      }
      const created = handoff.reservations.finish(dispatched, { id: result.id, key: result.key });
      entry.receipt = created;
      entry.issue = { id: result.id, key: result.key, url: result.url };
      return {
        state: 'CREATED',
        reference: created.reference,
        generation: created.generation,
        issueUrl: result.url,
        allowedActions: ['REVIEW_UPDATE'],
      };
    } catch (error) {
      rethrowConsentRequired(error);
      const unknown = handoff.reservations.finish(dispatched, 'AMBIGUOUS');
      entry.receipt = unknown;
      return {
        state: 'UNKNOWN',
        reference: unknown.reference,
        generation: unknown.generation,
        allowedActions: ['RECONCILE'],
      };
    }
  }

  private async reconcile(scope: Scope, input: Body): Promise<Handoff> {
    if (!this.options.handoff) throw new Error('HANDOFF_DISABLED');
    const handoff = this.options.handoff;

    keys(input, ['reference', 'expectedGeneration', 'candidateKey', 'outcome']);
    requireInput(
      text(input.reference) &&
      revision(input.expectedGeneration) &&
      (input.candidateKey === undefined || text(input.candidateKey)) &&
      (input.outcome === undefined || text(input.outcome)),
    );

    if ((await handoff.isAdmin(scope.projectId)) !== true) throw new Error('ACCESS_DENIED');

    const entry = this.handoffs.get(input.reference);
    if (!entry || entry.scope.installationId !== scope.installationId || entry.scope.projectId !== scope.projectId) {
      throw new Error('NOT_FOUND');
    }
    if (entry.receipt.generation !== input.expectedGeneration) throw new Error('STALE_REVISION');

    const ev = await this.resolveEvidence(entry.product, entry.sample);
    if (ev.evidence.status === 'DENIED') throw new Error('ACCESS_DENIED');

    const admin = {
      installation: entry.check.installation,
      project: entry.check.project,
      productKey: entry.check.productKey,
      market: entry.check.market,
      topic: entry.check.topic,
      page: entry.check.page,
      simulated: entry.check.simulated,
      user: scope.userId,
      admin: true,
      browse: true,
      sourceAccess: true,
    };

    const action = input.outcome ?? 'LINK';
    if (action === 'EMPTY_SEARCH') throw new Error('INVALID_INPUT');

    if (action === 'REJECTED' || action === 'CANCELLED_BEFORE_DISPATCH') {
      try {
        handoff.reservations.release(admin, entry.receipt, action, true);
      } catch {
        throw new Error('HANDOFF_CONFLICT');
      }
      this.handoffs.delete(input.reference);
      return {
        state: 'CLOSED',
        reference: entry.receipt.reference,
        generation: entry.receipt.generation + 1,
        allowedActions: [],
      };
    }

    if (action === 'LINK' || action === 'CLOSE') {
      const candidate = await handoff.lookupIssue({
        reference: input.reference,
        candidateKey: input.candidateKey as string | undefined,
      });
      if (!candidate || candidate.visible !== true || candidate.reference !== input.reference) {
        throw new Error('INVALID_INPUT');
      }
      if (action === 'LINK') {
        let linked: ReturnType<LocalReservations['link']>;
        try {
          linked = handoff.reservations.link(admin, entry.receipt, candidate);
        } catch {
          throw new Error('HANDOFF_CONFLICT');
        }
        entry.receipt = linked;
        entry.issue = { id: candidate.id, key: candidate.key, url: candidate.url };
        return {
          state: 'CREATED',
          reference: linked.reference,
          generation: linked.generation,
          issueUrl: candidate.url,
          allowedActions: ['REVIEW_UPDATE'],
        };
      } else {
        let closed: ReturnType<LocalReservations['close']>;
        try {
          closed = handoff.reservations.close(admin, entry.receipt, candidate);
        } catch {
          throw new Error('HANDOFF_CONFLICT');
        }
        entry.receipt = closed;
        return {
          state: 'CLOSED',
          reference: closed.reference,
          generation: closed.generation,
          issueUrl: candidate.url,
          allowedActions: [],
        };
      }
    }

    throw new Error('INVALID_INPUT');
  }

  private async pageUpdate(scope: Scope, input: Body): Promise<Operations['reviewUpdate']['output']> {
    keys(input, ['runId', 'expectedRevision', 'publicText', 'capturedAt', 'coverage', 'coverageReason']);
    requireInput(
      text(input.runId) &&
      revision(input.expectedRevision) &&
      typeof input.publicText === 'string' &&
      text(input.capturedAt) &&
      (input.coverage === 'PRESENT' || input.coverage === 'MISSING' ||
        input.coverage === 'CONFLICTING' || input.coverage === 'UNSURE') &&
      typeof input.coverageReason === 'string',
    );
    const row = this.store.getRun(scope, input.runId);
    const meta = this.metadata.get(input.runId);
    if (!meta) throw new Error('INCOMPLETE_RUN');
    if (row.revision !== input.expectedRevision) throw new Error('STALE_REVISION');

    const { evidence } = await this.resolveEvidence(row.product.profile, meta.sample);
    if (evidence.status === 'DENIED') throw new Error('ACCESS_DENIED');

    const previous: PageReview = meta.latestPage ?? meta.review?.page ?? { status: 'UNANSWERED' };
    const current: PageReview = {
      status: input.coverage,
      text: input.publicText,
      capturedAt: input.capturedAt,
      overrideReason: input.coverageReason,
    };
    const outcome = reviewUpdateDomain(previous, current, evidence);
    this.store.bumpRunRevision(scope, input.runId, input.expectedRevision);
    meta.latestPage = current;
    meta.lastPageUpdate = { pageStatus: outcome.status, reviewedAt: input.capturedAt, nextAction: outcome.reason };
    return meta.lastPageUpdate;
  }
}
