/** Experiment only: no resolver exposes this module, and no production reservation uses it. */
export type RecordState = { revision: number; state: 'HELD' | 'UNKNOWN' | 'RECONCILED'; owner: string };
export interface ConditionalStore {
  createIfAbsent(key: string, value: RecordState): Promise<boolean>;
  transition(key: string, expected: RecordState, next: RecordState): Promise<boolean>;
  deleteIfCurrent(key: string, expected: RecordState): Promise<boolean>;
  get(key: string): Promise<RecordState | undefined>;
}
export type ExperimentReport = { creation: boolean; conditionalTransition: boolean; competingReconciliation: boolean; interruptedWorker: 'UNVERIFIED'; deletion: boolean; cleanup: boolean };

/** Workers must be independent invocations in the live experiment; this runner only coordinates them. */
export async function runExperiment(store: ConditionalStore, prefix: string, nonce: string): Promise<ExperimentReport> {
  if (!/^gd02-test-[a-zA-Z0-9_-]{0,60}$/.test(prefix) || !/^[a-zA-Z0-9_-]{8,40}$/.test(nonce)) throw new Error('INVALID_TEST_SCOPE');
  const key = `${prefix}-${nonce}`;
  const a: RecordState = { revision: 1, state: 'HELD', owner: 'worker-a' };
  const b: RecordState = { revision: 1, state: 'HELD', owner: 'worker-b' };
  const created = await Promise.all([store.createIfAbsent(key, a), store.createIfAbsent(key, b)]);
  const winner = created[0] ? a : b;
  const observed = await store.get(key);
  const creation = created.filter(Boolean).length === 1 && observed?.revision === winner.revision && observed.state === winner.state && observed.owner === winner.owner;
  if (!creation) return { creation: false, conditionalTransition: false, competingReconciliation: false, interruptedWorker: 'UNVERIFIED', deletion: false, cleanup: false };
  const unknown: RecordState = { ...winner, revision: 2, state: 'UNKNOWN' };
  const moved = await store.transition(key, winner, unknown);
  const stale = await store.transition(key, winner, { ...winner, revision: 2, state: 'RECONCILED' });
  const conditionalTransition = moved && !stale;
  if (!conditionalTransition) return { creation, conditionalTransition: false, competingReconciliation: false, interruptedWorker: 'UNVERIFIED', deletion: false, cleanup: false };
  const r1: RecordState = { revision: 3, state: 'RECONCILED', owner: 'reconciler-a' };
  const r2: RecordState = { revision: 3, state: 'RECONCILED', owner: 'reconciler-b' };
  const reconciled = await Promise.all([store.transition(key, unknown, r1), store.transition(key, unknown, r2)]);
  const competingReconciliation = reconciled.filter(Boolean).length === 1;
  if (!competingReconciliation) return { creation, conditionalTransition, competingReconciliation: false, interruptedWorker: 'UNVERIFIED', deletion: false, cleanup: false };
  const current = reconciled[0] ? r1 : r2;
  const staleDelete = await store.deleteIfCurrent(key, unknown);
  const deleted = await store.deleteIfCurrent(key, current);
  const resurrected = await store.transition(key, current, { ...current, revision: 4 });
  const cleanup = (await store.get(key)) === undefined;
  return { creation, conditionalTransition, competingReconciliation, interruptedWorker: 'UNVERIFIED', deletion: !staleDelete && deleted && !resurrected, cleanup };
}
