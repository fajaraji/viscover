import { policyFromForgeEnvironment } from './forge-policy-source.ts';
import { createGd02Handlers } from './handlers.ts';
import { observedWorker } from './observed-worker.ts';
import type { ExperimentContext } from './authorization.ts';
import type { WorkerCommand } from './worker-endpoint.ts';

/** Review-only server binding. Intentionally not registered with @forge/resolver. */
export async function candidateWorker(context: ExperimentContext, command: WorkerCommand) {
  const policy = policyFromForgeEnvironment();
  if (!policy) throw new Error('EXPERIMENT_DISABLED');
  const handlers = createGd02Handlers(policy);
  return observedWorker(handlers.worker, context, command, event => console.info(event));
}
