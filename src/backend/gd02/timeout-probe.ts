import { authorizeExperiment, type ExperimentContext, type ExperimentPolicy } from './authorization.ts';
import { runWorkerCommand } from './worker-endpoint.ts';
import type { ConditionalStore } from './experiment.ts';

/** No storage write: observe the platform deadline, not a late service completion. */
export async function runTimeoutProbe(
  context: ExperimentContext,
  policy: ExperimentPolicy,
  permissions: (projectId: string) => Promise<{ browse: boolean; administer: boolean }>,
  wait: () => Promise<void>,
  log: (event: 'gd02_timeout_probe_start' | 'gd02_timeout_probe_complete') => void,
) {
  await authorizeExperiment(context, policy, permissions);
  log('gd02_timeout_probe_start');
  await wait();
  log('gd02_timeout_probe_complete');
  return { completed: true };
}

/** A completed exclusive create precedes the wait; no storage request remains in flight. */
export async function runHeldTimeoutProbe(
  context: ExperimentContext,
  policy: ExperimentPolicy,
  permissions: (projectId: string) => Promise<{ browse: boolean; administer: boolean }>,
  store: ConditionalStore,
  nonce: string,
  wait: () => Promise<void>,
  log: (event: 'gd02_held_probe_created' | 'gd02_held_probe_complete') => void,
) {
  const created = await runWorkerCommand(context, policy, permissions, store, { nonce, worker: 'worker-a', action: 'create' });
  if (created.applied !== true) throw new Error('HELD_PROBE_NOT_CREATED');
  log('gd02_held_probe_created');
  await wait();
  log('gd02_held_probe_complete');
  return { completed: true };
}
