import { asUser, route, type Route } from '@forge/api';
import { kvs, Filter, FilterConditions, ForgeKvsAPIError } from '@forge/kvs';
import type { ConditionalStore, RecordState } from './experiment.ts';
import { forgeIntegrationPort } from './forge-integration.ts';
import { withStorageTiming } from './storage-timing.ts';

const ENTITY = 'gd02-experiment';

/** Candidate mappings must be confirmed against real Forge before enabling a live experiment. */
export function isKnownExperimentConflict(error: unknown): boolean {
  if (!(error instanceof ForgeKvsAPIError)) return false;
  return (error.code === 'KEY_CONFLICT' && error.responseDetails.status === 409)
    || (error.code === 'CONDITIONAL_CHECK_FAILED' && error.responseDetails.status === 400);
}

/** Bound to the real Forge SDK, but not registered as an externally callable resolver. */
export function createForgeRuntime(pageSize = 50) {
  const user = asUser();
  const integration = forgeIntegrationPort({
    requestJira: path => user.requestJira(path as Route),
    requestConfluence: path => user.requestConfluence(path as Route),
  }, route, pageSize);
  const matches = (expected: RecordState) => new Filter<RecordState>()
    .and('revision', FilterConditions.equalTo(expected.revision))
    .and('state', FilterConditions.equalTo(expected.state))
    .and('owner', FilterConditions.equalTo(expected.owner));
  async function attempt(operation: () => Promise<unknown>): Promise<boolean> {
    try { await operation(); return true; }
    catch (error) { if (isKnownExperimentConflict(error)) return false; throw error; }
  }
  const store: ConditionalStore = {
    get: key => kvs.entity<RecordState>(ENTITY).get(key),
    createIfAbsent: (key, value) => attempt(() => kvs.entity<RecordState>(ENTITY).set(key, value, { keyPolicy: 'FAIL_IF_EXISTS' })),
    transition: (key, expected, next) => attempt(() => kvs.transact().set(key, next, { entityName: ENTITY, conditions: matches(expected) }).execute()),
    deleteIfCurrent: (key, expected) => attempt(() => kvs.transact().delete(key, { entityName: ENTITY, conditions: matches(expected) }).execute()),
  };
  return { integration, store: withStorageTiming(store, event => console.info(event)) };
}
