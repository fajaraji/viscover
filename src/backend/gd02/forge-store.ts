import type { ConditionalStore, RecordState } from './experiment.ts';

/** SDK interfaces are injected; the experiment is not connected to a resolver. */
type Condition = unknown;
type Transaction = {
  set(key: string, value: RecordState, options: { entityName: string; conditions: Condition }): Transaction;
  delete(key: string, options: { entityName: string; conditions: Condition }): Transaction;
  execute(): Promise<unknown>;
};
type Sdk = {
  entity(name: string): { get(key: string): Promise<RecordState | undefined>; set(key: string, value: RecordState, options: { keyPolicy: 'FAIL_IF_EXISTS' }): Promise<unknown> };
  transact(): Transaction;
};

/** Caller must supply a verified Forge filter matching revision, state and owner. */
export function forgeExperimentStore(kvs: Sdk, conditionFor: (expected: RecordState) => Condition, isConditionFailure: (error: unknown) => boolean): ConditionalStore {
  const entityName = 'gd02-experiment';
  async function attempt(fn: () => Promise<unknown>): Promise<boolean> {
    try { await fn(); return true; } catch (error) { if (isConditionFailure(error)) return false; throw error; }
  }
  return {
    get: key => kvs.entity(entityName).get(key),
    createIfAbsent: (key, value) => attempt(() => kvs.entity(entityName).set(key, value, { keyPolicy: 'FAIL_IF_EXISTS' })),
    transition: (key, expected, next) => attempt(() => kvs.transact().set(key, next, { entityName, conditions: conditionFor(expected) }).execute()),
    deleteIfCurrent: (key, expected) => attempt(() => kvs.transact().delete(key, { entityName, conditions: conditionFor(expected) }).execute()),
  };
}
