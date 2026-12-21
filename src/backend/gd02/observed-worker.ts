import { randomUUID } from 'node:crypto';
import type { ExperimentContext } from './authorization.ts';
import type { WorkerCommand } from './worker-endpoint.ts';
import type { RecordState } from './experiment.ts';
import { rethrowConsentRequired } from './consent.ts';

type Outcome = { applied?: boolean; state?: RecordState | null };
type Worker = (context: ExperimentContext, command: WorkerCommand) => Promise<Outcome>;
type Event = { event: 'gd02_worker_start' | 'gd02_worker_complete' | 'gd02_worker_error'; probeToken: string; worker: 'worker-a' | 'worker-b' };

/** Unregistered wrapper. Logs contain no command, account, site, key or record. */
export async function observedWorker(worker: Worker, context: ExperimentContext, command: WorkerCommand, log: (event: Event) => void): Promise<{ probeToken: string; result: Outcome }> {
  if (!command || (command.worker !== 'worker-a' && command.worker !== 'worker-b')) throw new Error('INVALID_EXPERIMENT_COMMAND');
  const probeToken = randomUUID();
  log({ event: 'gd02_worker_start', probeToken, worker: command.worker });
  try {
    const result = await worker(context, command);
    log({ event: 'gd02_worker_complete', probeToken, worker: command.worker });
    return { probeToken, result };
  } catch (error) {
    log({ event: 'gd02_worker_error', probeToken, worker: command.worker });
    rethrowConsentRequired(error);
    throw new Error('GD02_WORKER_FAILED');
  }
}
