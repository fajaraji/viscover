import assert from 'node:assert/strict';
import { attachWorker, createCoordinator, type ChannelPort } from '../../src/ui/gd02-independent-channel.ts';
import type { WorkerCommand } from '../../src/backend/gd02/worker-endpoint.ts';

// In-process message bus tests protocol behavior only; it is not evidence of separate Forge execution.
const subscribers = new Set<(message: unknown) => void>();
const port = (): ChannelPort => ({
  post(message) { queueMicrotask(() => { for (const listener of subscribers) listener(message); }); },
  listen(listener) { subscribers.add(listener); return () => subscribers.delete(listener); },
});
let calls = 0;
const stopA = attachWorker(port(), 'worker-a', 'session-a', async command => { calls++; return { applied: command.worker === 'worker-a' }; });
const stopB = attachWorker(port(), 'worker-b', 'session-b', async command => { calls++; return { applied: command.worker === 'worker-b' }; });
const coordinator = createCoordinator(port(), 'coord-123', { 'worker-a': 'session-a', 'worker-b': 'session-b' }, () => `request-${++calls}`, 1000);
const a: WorkerCommand = { nonce: 'abcdefgh', worker: 'worker-a', action: 'create' };
const b: WorkerCommand = { ...a, worker: 'worker-b' };
assert.deepEqual(await Promise.all([coordinator.a(a), coordinator.b(b)]), [{ applied: true }, { applied: true }]);
await assert.rejects(() => coordinator.a(b), /INVALID_WORKER/);
coordinator.close();
await assert.rejects(() => coordinator.a(a), /COORDINATOR_CLOSED/);
stopA(); stopB();
assert.equal(subscribers.size, 0);
assert.throws(() => createCoordinator(port(), 'coord-123', { 'worker-a': 'same-session', 'worker-b': 'same-session' }, () => 'request-1', 1000), /INVALID_SESSIONS/);

let duplicateCalls = 0;
const duplicatePort = port();
const stopDuplicate = attachWorker(duplicatePort, 'worker-a', 'session-c', async () => { duplicateCalls++; return { applied: true }; });
const call = { kind: 'call', coordinator: 'coord-456', session: 'session-c', request: 'request-duplicate', command: a };
duplicatePort.post(call); duplicatePort.post(call);
await new Promise<void>(resolve => queueMicrotask(resolve));
await new Promise<void>(resolve => queueMicrotask(resolve));
assert.equal(duplicateCalls, 1, 'duplicate messages must not repeat a storage operation');
stopDuplicate();

let lostReplyCalls = 0;
let lostReplyListener: (message: unknown) => void = () => {};
const lostReplyPort: ChannelPort = {
  post() { throw new Error('channel closed'); },
  listen(listener) { lostReplyListener = listener; return () => {}; },
};
const stopLostReply = attachWorker(lostReplyPort, 'worker-a', 'session-f', async () => { lostReplyCalls++; return { applied: true }; });
lostReplyListener({ ...call, session: 'session-f', request: 'request-lost-reply' });
await new Promise<void>(resolve => setTimeout(resolve, 0));
assert.equal(lostReplyCalls, 1, 'a failed reply must not retry a possibly applied operation');
stopLostReply();

const unused = port();
const pending = createCoordinator(unused, 'coord-789', { 'worker-a': 'session-d', 'worker-b': 'session-e' }, () => 'request-close', 1000);
const promise = pending.a(a);
pending.close();
await assert.rejects(promise, /COORDINATOR_CLOSED/);
assert.equal(subscribers.size, 0, 'closing a coordinator must detach its listener');
console.log('GD-02 independent-channel protocol passed locally; Forge execution remains unverified.');
