import type { Invocation } from './two-invocation-driver.ts';

/** Explicit operator action after platform timeout evidence; never called automatically. */
export async function reconcileHeldProbe(a: Invocation, b: Invocation, nonce: string): Promise<boolean> {
  if (!/^[a-zA-Z0-9_-]{8,40}$/.test(nonce) || a === b) throw new Error('INVALID_VERIFICATION_INPUT');
  const held = await a({ nonce, worker: 'worker-a', action: 'read' });
  if (!held.state || held.state.revision !== 1 || held.state.state !== 'HELD' || held.state.owner !== 'worker-a') return false;
  const unknown = await a({ nonce, worker: 'worker-a', action: 'markUnknown' });
  if (unknown.applied !== true) return false;
  const [left, right] = await Promise.all([
    a({ nonce, worker: 'worker-a', originalOwner: 'worker-a', action: 'reconcile' }),
    b({ nonce, worker: 'worker-b', originalOwner: 'worker-a', action: 'reconcile' }),
  ]);
  if (typeof left.applied !== 'boolean' || typeof right.applied !== 'boolean' || Number(left.applied) + Number(right.applied) !== 1) return false;
  const winner = left.applied ? 'worker-a' : 'worker-b';
  const invoke = left.applied ? a : b;
  const observed = await invoke({ nonce, worker: winner, action: 'read' });
  if (!observed.state || observed.state.revision !== 3 || observed.state.state !== 'RECONCILED' || observed.state.owner !== winner) return false;
  const deleted = await invoke({ nonce, worker: winner, action: 'delete' });
  if (deleted.applied !== true) return false;
  const final = await invoke({ nonce, worker: winner, action: 'read' });
  if (!Object.hasOwn(final, 'state')) throw new Error('INVALID_WORKER_RESPONSE');
  return final.state === null;
}
