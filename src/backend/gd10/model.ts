import { normalizePublicUrl } from '../../shared/gd03-input.ts';

// Local test model only. All facts, permissions and issue observations are
// supplied by the test harness. No storage, transport or browser entry point.
type Scope = {
  installation: string; project: string; productKey: string; market: string;
  topic: string; page: string; simulated: boolean;
};
export type Check = Scope & {
  user: string; run: string; expiresAt: number; evidence: string; review: string;
  payload: string; fieldsSupported: boolean; ready: boolean;
  browse: boolean; create: boolean; sourceAccess: boolean;
};
type Admin = Scope & { user: string; admin: boolean; browse: boolean; sourceAccess: boolean };
type Issue = { id: string; key: string };
type Candidate = Issue & { scope: Scope; reference: string; visible: boolean };
type State = 'PENDING' | 'UNKNOWN' | 'MANUAL_PENDING' | 'CREATED' | 'CLOSED';
type Receipt = Readonly<{ reference: string; generation: number; state: State }>;
type Preview = Readonly<{ generation: number; reference: string }>;
type Binding = { scope: string; value: string };
type Row = {
  receipt: Receipt; manual: boolean; dispatched: boolean; issue?: Issue;
  closedAt?: number; evidence: string; review: string; binding?: Binding;
};

function requireCheck(value: unknown): asserts value {
  if (!value) throw new Error('Handoff unavailable. Refresh access and evidence or ask a project administrator.');
}

function scopeKey(s: Scope) {
  const page = normalizePublicUrl(s.page);
  const fields = [s.installation, s.project, s.productKey, s.market, s.topic];
  requireCheck(page.ok && fields.every(v => v.trim()) && typeof s.simulated === 'boolean');
  return JSON.stringify([...fields, page.value, s.simulated]);
}

// Each synchronous state change models one indivisible transition in a single
// JS process. This cannot prove cross-worker exclusion or durable recovery.
export class LocalReservations {
  private readonly now: () => number;
  private readonly previews = new WeakMap<Preview, Binding>();
  private readonly workers = new WeakMap<Receipt, string>();
  private readonly rows = new Map<string, Row>();
  private readonly generations = new Map<string, number>();
  private readonly previous = new Map<string, Pick<Row, 'review' | 'evidence'>>();
  private posts = 0;
  get simulatedPosts() { return this.posts; }

  constructor(now: () => number = Date.now) { this.now = now; }

  private bind(c: Check): Binding {
    requireCheck(c.browse === true && c.create === true && c.sourceAccess === true && c.ready === true &&
      Number.isFinite(c.expiresAt) && this.now() < c.expiresAt && typeof c.fieldsSupported === 'boolean' &&
      [c.user, c.run, c.evidence, c.review, c.payload].every(v => v.trim()));
    return { scope: scopeKey(c), value: JSON.stringify([c.user, c.run, c.expiresAt, c.evidence, c.review, c.payload, c.fieldsSupported]) };
  }

  private generation(key: string) { return this.generations.get(key) ?? 0; }
  private advance(key: string) {
    const generation = this.generation(key) + 1;
    this.generations.set(key, generation);
    return generation;
  }

  preview(c: Check): Preview {
    const binding = this.bind(c);
    const prior = this.previous.get(binding.scope);
    const row = this.rows.get(binding.scope);
    requireCheck(!row || row.receipt.state === 'CLOSED');
    requireCheck(!prior || (prior.evidence !== c.evidence && prior.review !== c.review));
    const token = Object.freeze({ generation: this.generation(binding.scope), reference: crypto.randomUUID() });
    this.previews.set(token, binding);
    return token;
  }

  claim(token: Preview, current: Check, consent: boolean): Receipt {
    const expected = this.previews.get(token);
    const binding = this.bind(current);
    requireCheck(consent === true && expected?.scope === binding.scope && expected.value === binding.value &&
      this.generation(binding.scope) === token.generation);
    const receipt = Object.freeze({ reference: token.reference, generation: this.advance(binding.scope), state: 'PENDING' as const });
    this.rows.set(binding.scope, { receipt, manual: !current.fieldsSupported, dispatched: false,
      evidence: current.evidence, review: current.review, binding });
    this.workers.set(receipt, binding.scope);
    return receipt;
  }

  private pending(worker: Receipt) {
    const key = this.workers.get(worker);
    const row = key && this.rows.get(key);
    requireCheck(row && row.receipt === worker && worker.state === 'PENDING');
    return row;
  }

  dispatch(worker: Receipt, current: Check): Receipt {
    const row = this.pending(worker);
    const binding = this.bind(current);
    requireCheck(!row.dispatched && row.binding?.scope === binding.scope && row.binding.value === binding.value);
    row.dispatched = true;
    delete row.binding;
    if (row.manual) return this.transition(row, 'MANUAL_PENDING');
    this.posts++;
    return worker;
  }

  finish(worker: Receipt, outcome: Issue | 'AMBIGUOUS'): Receipt {
    const row = this.pending(worker);
    requireCheck(row.dispatched && !row.manual);
    if (outcome === 'AMBIGUOUS' || !outcome.id || !outcome.key) return this.transition(row, 'UNKNOWN');
    row.issue = { id: outcome.id, key: outcome.key };
    return this.transition(row, 'CREATED');
  }

  private transition(row: Row, state: State): Receipt {
    row.receipt = Object.freeze({ ...row.receipt, state });
    return row.receipt;
  }

  private verify(admin: Admin, receipt: Receipt, candidate?: Candidate): Row {
    requireCheck(admin.admin === true && admin.user && admin.browse === true && admin.sourceAccess === true);
    const key = scopeKey(admin);
    const row = this.rows.get(key);
    requireCheck(row && row.receipt === receipt);
    if (candidate) requireCheck(candidate.visible === true && scopeKey(candidate.scope) === key &&
      candidate.reference === receipt.reference && candidate.id && candidate.key);
    return row;
  }

  link(admin: Admin, receipt: Receipt, candidate: Candidate): Receipt {
    const row = this.verify(admin, receipt, candidate);
    requireCheck(row.dispatched && ['PENDING', 'UNKNOWN', 'MANUAL_PENDING'].includes(receipt.state));
    row.issue = { id: candidate.id, key: candidate.key };
    return this.transition(row, 'CREATED');
  }

  release(admin: Admin, receipt: Receipt, proof: 'REJECTED' | 'CANCELLED_BEFORE_DISPATCH' | 'EMPTY_SEARCH', terminated: boolean) {
    const row = this.verify(admin, receipt);
    requireCheck(terminated === true && (receipt.state === 'UNKNOWN' || receipt.state === 'PENDING'));
    requireCheck(row.dispatched ? !row.manual && proof === 'REJECTED' : proof === 'CANCELLED_BEFORE_DISPATCH');
    const key = scopeKey(admin);
    this.rows.delete(key);
    this.advance(key);
  }

  close(admin: Admin, receipt: Receipt, candidate: Candidate & { done: boolean }): Receipt {
    const row = this.verify(admin, receipt, candidate);
    requireCheck(receipt.state === 'CREATED' && candidate.done === true &&
      row.issue?.id === candidate.id && row.issue.key === candidate.key);
    const key = scopeKey(admin);
    row.closedAt = this.now();
    this.previous.set(key, { evidence: row.evidence, review: row.review });
    this.advance(key);
    return this.transition(row, 'CLOSED');
  }

  // Deleting a private run cannot remove a shared hold. Fence undispatched workers.
  invalidate(scope: Scope) {
    const key = scopeKey(scope);
    const row = this.rows.get(key);
    if (row) delete row.binding;
    this.advance(key);
  }

  expireClosed() {
    for (const [key, row] of this.rows) {
      if (row.closedAt !== undefined && this.now() >= row.closedAt + 30 * 86400000) {
        this.rows.delete(key);
        this.advance(key);
      }
    }
  }
}
