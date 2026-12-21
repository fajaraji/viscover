import { authorizeExperiment, type ExperimentContext, type ExperimentPolicy } from './authorization.ts';
import type { ConditionalStore, RecordState } from './experiment.ts';

type Worker = 'worker-a' | 'worker-b';
export type WorkerCommand = { nonce: string; action: 'create' | 'markUnknown' | 'reconcile' | 'delete' | 'lateTransition' | 'read'; worker: Worker; originalOwner?: Worker };
const workers = new Set(['worker-a', 'worker-b']);

/** A proposed server-side entry point; never register without a reviewed server policy. */
export async function runWorkerCommand(context: ExperimentContext, policy: ExperimentPolicy, permissions: (project: string) => Promise<{ browse: boolean; administer: boolean }>, store: ConditionalStore, command: WorkerCommand): Promise<{ applied?: boolean; state?: RecordState | null }> {
  const authorized = await authorizeExperiment(context, policy, permissions);
  if (!command || typeof command.nonce !== 'string' || !/^[a-zA-Z0-9_-]{8,40}$/.test(command.nonce) || !workers.has(command.worker) || (command.originalOwner !== undefined && !workers.has(command.originalOwner))) throw new Error('INVALID_EXPERIMENT_COMMAND');
  const key = `${authorized.prefix}-${command.nonce}`;
  const held: RecordState = { revision: 1, state: 'HELD', owner: command.originalOwner ?? command.worker };
  const unknown: RecordState = { ...held, revision: 2, state: 'UNKNOWN' };
  const reconciled: RecordState = { revision: 3, state: 'RECONCILED', owner: command.worker };
  switch (command.action) {
    case 'create': return { applied: await store.createIfAbsent(key, { ...held, owner: command.worker }) };
    case 'markUnknown': return { applied: await store.transition(key, held, unknown) };
    case 'reconcile': return { applied: await store.transition(key, unknown, reconciled) };
    case 'delete': return { applied: await store.deleteIfCurrent(key, reconciled) };
    case 'lateTransition': return { applied: await store.transition(key, reconciled, { ...reconciled, revision: 4 }) };
    case 'read': return { state: (await store.get(key)) ?? null };
    default: throw new Error('INVALID_EXPERIMENT_COMMAND');
  }
}
