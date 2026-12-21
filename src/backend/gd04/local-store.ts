const randomUUID = () => globalThis.crypto.randomUUID();
import type { Answer, Product, RunState } from '../../shared/contracts.ts';

// Local model only. Never register this class as a Forge resolver or storage adapter.
export type Scope = { installationId: string; projectId: string; userId: string };
type ProductRow = { id: string; revision: number; profile: Product };
type RunRow = { id: string; revision: number; product: ProductRow; question: string; state: RunState; createdAt: number; expiresAt: number; attemptIds: string[]; independentRepeatIds: string[]; deleting: boolean; parentId?: string };
type Cursor = { scope: string; kind: 'runs' | 'products'; ids: string[]; offset: number };
const sevenDays = 7 * 24 * 60 * 60 * 1000;
const transitions: Record<RunState, readonly RunState[]> = { QUEUED: ['RUNNING', 'COMPLETE', 'PARTIAL', 'FAILED'], RUNNING: ['COMPLETE', 'PARTIAL', 'FAILED'], COMPLETE: [], PARTIAL: [], FAILED: [] };
const copy = <T>(value: T): T => structuredClone(value);
const key = (scope: Scope) => JSON.stringify([scope.installationId, scope.projectId, scope.userId]);

export class LocalPrivateStore {
  private products = new Map<string, Map<string, ProductRow>>();
  private runs = new Map<string, Map<string, RunRow>>();
  private attempts = new Map<string, Map<string, Map<string, Answer>>>();
  private cursors = new Map<string, Cursor>();
  private readonly authorized: (scope: Scope) => boolean;
  private readonly now: () => number;
  constructor(authorized: (scope: Scope) => boolean, now: () => number = Date.now) { this.authorized = authorized; this.now = now; }
  private scope(scope: Scope): string {
    if (!scope.installationId || !scope.projectId || !scope.userId || !this.authorized(scope)) throw new Error('ACCESS_DENIED');
    return key(scope);
  }
  private productRows(s: string) { let rows = this.products.get(s); if (!rows) this.products.set(s, rows = new Map()); return rows; }
  private runRows(s: string) { let rows = this.runs.get(s); if (!rows) this.runs.set(s, rows = new Map()); return rows; }
  saveProduct(scope: Scope, profile: Product, expected?: { id: string; revision: number }): ProductRow {
    const rows = this.productRows(this.scope(scope));
    if (!expected) { const row = { id: randomUUID(), revision: 1, profile: copy(profile) }; rows.set(row.id, row); return copy(row); }
    const row = rows.get(expected.id); if (!row) throw new Error('NOT_FOUND');
    if (row.revision !== expected.revision) throw new Error('STALE_REVISION');
    const next = { id: row.id, revision: row.revision + 1, profile: copy(profile) }; rows.set(row.id, next); return copy(next);
  }
  productsFor(scope: Scope) {
    return copy([...this.productRows(this.scope(scope)).values()]);
  }
  listProducts(scope: Scope, limit: number, cursor?: string): { items: ProductRow[]; cursor?: string } {
    const s = this.scope(scope); if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new Error('INVALID_PAGE');
    let page: Cursor;
    if (cursor) { const existing = this.cursors.get(cursor); if (!existing || existing.scope !== s || existing.kind !== 'products') throw new Error('INVALID_CURSOR'); page = existing; }
    else page = { scope: s, kind: 'products', ids: [...this.productRows(s).values()].sort((a, b) => a.id.localeCompare(b.id)).map(r => r.id), offset: 0 };
    const items: ProductRow[] = [];
    while (page.offset < page.ids.length && items.length < limit) {
      const row = this.productRows(s).get(page.ids[page.offset++]);
      if (row) items.push(copy(row));
    }
    if (cursor) this.cursors.delete(cursor);
    if (page.offset === page.ids.length) return { items };
    const next = randomUUID(); this.cursors.set(next, page); return { items, cursor: next };
  }
  deleteProduct(scope: Scope, id: string, revision: number) {
    const rows = this.productRows(this.scope(scope));
    if (rows.get(id)?.revision !== revision) throw new Error('STALE_REVISION');
    rows.delete(id);
  }
  startRun(scope: Scope, productId: string, revision: number, question: string, attempts: Answer[], independentRepeatIds: string[] = []): string {
    const s = this.scope(scope), product = this.productRows(s).get(productId);
    if (!product) throw new Error('NOT_FOUND');
    if (product.revision !== revision) throw new Error('STALE_REVISION');
    const ids = new Set(attempts.map(a => a.attemptId));
    if (ids.size !== attempts.length || attempts.some(a => !a.attemptId) || new Set(independentRepeatIds).size !== independentRepeatIds.length || independentRepeatIds.some(id => !ids.has(id))) throw new Error('INVALID_ATTEMPTS');
    const createdAt = this.now(), id = randomUUID();
    const mapping = new Map(attempts.map(a => [a.attemptId, randomUUID()]));
    const records = new Map(attempts.map(a => { const attemptId = mapping.get(a.attemptId)!; return [attemptId, { ...copy(a), attemptId, sourceObservationId: a.sourceObservationId ?? a.attemptId }] as const; }));
    const row: RunRow = { id, revision: 1, product: copy(product), question, state: 'QUEUED', createdAt, expiresAt: createdAt + sevenDays, attemptIds: [...records.keys()], independentRepeatIds: independentRepeatIds.map(ref => mapping.get(ref)!), deleting: false };
    let scoped = this.attempts.get(s); if (!scoped) this.attempts.set(s, scoped = new Map()); scoped.set(id, records);
    this.runRows(s).set(id, row); return id;
  }
  private visible(scope: Scope, id: string): RunRow {
    const row = this.runRows(this.scope(scope)).get(id);
    if (!row || row.deleting || this.now() >= row.expiresAt) throw new Error('NOT_FOUND');
    return row;
  }
  getRun(scope: Scope, id: string) {
    const row = this.visible(scope, id), records = this.attempts.get(key(scope))?.get(id);
    if (!records || row.attemptIds.some(attemptId => !records.has(attemptId))) throw new Error('INCOMPLETE_RUN');
    return copy({ ...row, attempts: row.attemptIds.map(attemptId => records.get(attemptId)!) });
  }
  setStatus(scope: Scope, id: string, revision: number, state: RunState) {
    const row = this.visible(scope, id); if (row.revision !== revision) throw new Error('STALE_REVISION');
    if (!transitions[row.state].includes(state)) throw new Error('INVALID_TRANSITION');
    row.state = state; row.revision++; return row.revision;
  }
  bumpRunRevision(scope: Scope, id: string, expectedRevision: number): number {
    const row = this.visible(scope, id);
    if (row.revision !== expectedRevision) throw new Error('STALE_REVISION');
    row.revision++;
    return row.revision;
  }
  startDerivedRun(scope: Scope, parentId: string, updatedProfile: Product): string {
    const s = this.scope(scope);
    const parent = this.visible(scope, parentId);
    const parentRecords = this.attempts.get(s)?.get(parentId);
    if (!parentRecords || parent.attemptIds.some(attemptId => !parentRecords.has(attemptId))) throw new Error('INCOMPLETE_RUN');
    const id = randomUUID();
    const records = new Map<string, Answer>();
    for (const attemptId of parent.attemptIds) records.set(attemptId, copy(parentRecords.get(attemptId)!));
    const row: RunRow = {
      id,
      revision: 1,
      product: { ...copy(parent.product), profile: copy(updatedProfile) },
      question: parent.question,
      state: parent.state,
      createdAt: this.now(),
      expiresAt: parent.expiresAt,
      attemptIds: [...parent.attemptIds],
      independentRepeatIds: [...parent.independentRepeatIds],
      deleting: false,
      parentId: parent.id,
    };
    let scoped = this.attempts.get(s); if (!scoped) this.attempts.set(s, scoped = new Map());
    scoped.set(id, records);
    this.runRows(s).set(id, row);
    return id;
  }
  listRuns(scope: Scope, limit: number, cursor?: string): { items: Pick<RunRow, 'id' | 'revision' | 'state' | 'createdAt' | 'expiresAt'>[]; cursor?: string } {
    const s = this.scope(scope); if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new Error('INVALID_PAGE');
    let page: Cursor;
    if (cursor) { const existing = this.cursors.get(cursor); if (!existing || existing.scope !== s || existing.kind !== 'runs') throw new Error('INVALID_CURSOR'); page = existing; }
    else page = { scope: s, kind: 'runs', ids: [...this.runRows(s).values()].sort((a, b) => b.createdAt - a.createdAt || a.id.localeCompare(b.id)).map(r => r.id), offset: 0 };
    const items: Pick<RunRow, 'id' | 'revision' | 'state' | 'createdAt' | 'expiresAt'>[] = [];
    while (page.offset < page.ids.length && items.length < limit) {
      const row = this.runRows(s).get(page.ids[page.offset++]);
      if (row && !row.deleting && this.now() < row.expiresAt) items.push({ id: row.id, revision: row.revision, state: row.state, createdAt: row.createdAt, expiresAt: row.expiresAt });
    }
    if (cursor) this.cursors.delete(cursor);
    if (page.offset === page.ids.length) return { items };
    const next = randomUUID(); this.cursors.set(next, page); return { items, cursor: next };
  }
  deleteRun(scope: Scope, id: string, revision: number, erase: () => void = () => {}) {
    const s = this.scope(scope), row = this.visible(scope, id);
    if (row.revision !== revision) throw new Error('STALE_REVISION');
    row.deleting = true; this.cleanupRow(s, row, erase);
  }
  private cleanupRow(s: string, row: RunRow, erase: () => void) { erase(); this.attempts.get(s)?.delete(row.id); this.runRows(s).delete(row.id); }
  // Failure leaves a tombstone for the next cleanup pass. This map is not durable.
  cleanup(scope: Scope, erase: (id: string) => void = () => {}): { pending: number } {
    const s = this.scope(scope); let pending = 0;
    for (const row of this.runRows(s).values()) if (row.deleting || this.now() >= row.expiresAt) {
      row.deleting = true; try { this.cleanupRow(s, row, () => erase(row.id)); } catch { pending++; }
    }
    return { pending };
  }
}
