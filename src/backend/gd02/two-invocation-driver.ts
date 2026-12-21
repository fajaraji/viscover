import type { WorkerCommand } from './worker-endpoint.ts';
import type { RecordState } from './experiment.ts';

type Result = { applied?: boolean; state?: RecordState | null };
export type Invocation = (command: WorkerCommand) => Promise<Result>;
export type DriverResult = { exclusiveCreation: boolean; staleTransitionRejected: boolean; competingReconciliation: boolean; staleDeletionRejected: boolean; deletion: boolean; lateTransitionRejected: boolean; cleanup: boolean; interruption: 'UNVERIFIED'; independentInvocations: 'REQUIRES_EXTERNAL_EVIDENCE' };

/** Two independently dispatched resolver invocations are required; this function cannot prove that transport property. */
export async function verifyTwoInvocations(a: Invocation, b: Invocation, nonce: string): Promise<DriverResult> {
  if (!/^[a-zA-Z0-9_-]{8,40}$/.test(nonce) || a === b) throw new Error('INVALID_VERIFICATION_INPUT');
  const call = async (invoke: Invocation, worker: 'worker-a' | 'worker-b', action: WorkerCommand['action'], originalOwner?: 'worker-a' | 'worker-b') => {
    const response: unknown = await invoke({ nonce, worker, action, ...(originalOwner ? { originalOwner } : {}) });
    if (!response || typeof response !== 'object' || Array.isArray(response)) throw new Error('INVALID_WORKER_RESPONSE');
    return response as Result;
  };
  const check = (result: Result) => { if (typeof result.applied !== 'boolean') throw new Error('INVALID_WORKER_RESPONSE'); return result.applied; };
  const initial: DriverResult = { exclusiveCreation: false, staleTransitionRejected: false, competingReconciliation: false, staleDeletionRejected: false, deletion: false, lateTransitionRejected: false, cleanup: false, interruption: 'UNVERIFIED', independentInvocations: 'REQUIRES_EXTERNAL_EVIDENCE' };
  // A rejected/ambiguous call escapes; never retry or clean up an unknown outcome automatically.
  const created = (await Promise.all([call(a, 'worker-a', 'create'), call(b, 'worker-b', 'create')])).map(check);
  if (created.filter(Boolean).length !== 1) return initial;
  const owner = created[0] ? 'worker-a' : 'worker-b';
  const ownerCall = created[0] ? a : b;
  const held = (await call(ownerCall, owner, 'read')).state;
  if (!held || held.revision !== 1 || held.state !== 'HELD' || held.owner !== owner) return initial;
  initial.exclusiveCreation = true;
  if (!check(await call(ownerCall, owner, 'markUnknown'))) return initial;
  initial.staleTransitionRejected = !check(await call(ownerCall, owner, 'markUnknown'));
  if (!initial.staleTransitionRejected) return initial;
  const reconciled = (await Promise.all([call(a, 'worker-a', 'reconcile', owner), call(b, 'worker-b', 'reconcile', owner)])).map(check);
  if (reconciled.filter(Boolean).length !== 1) return initial;
  const winner = reconciled[0] ? 'worker-a' : 'worker-b';
  const loser = reconciled[0] ? 'worker-b' : 'worker-a';
  const winnerCall = reconciled[0] ? a : b;
  const loserCall = reconciled[0] ? b : a;
  const observed = (await call(winnerCall, winner, 'read')).state;
  if (!observed || observed.revision !== 3 || observed.state !== 'RECONCILED' || observed.owner !== winner) return initial;
  initial.competingReconciliation = true;
  initial.staleDeletionRejected = !check(await call(loserCall, loser, 'delete'));
  if (!initial.staleDeletionRejected) return initial;
  initial.deletion = check(await call(winnerCall, winner, 'delete'));
  if (!initial.deletion) return initial;
  initial.lateTransitionRejected = !check(await call(winnerCall, winner, 'lateTransition'));
  // A missing state is accepted only when the response explicitly includes the state property.
  const final = await call(winnerCall, winner, 'read');
  if (!Object.hasOwn(final, 'state')) throw new Error('INVALID_WORKER_RESPONSE');
  initial.cleanup = final.state === null;
  return initial;
}
