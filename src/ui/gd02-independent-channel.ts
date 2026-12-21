import type { Invocation } from '../backend/gd02/two-invocation-driver.ts';
import type { WorkerCommand } from '../backend/gd02/worker-endpoint.ts';

type Slot = 'worker-a' | 'worker-b';
export type ChannelPort = { post(message: unknown): void; listen(handler: (message: unknown) => void): () => void };
const id = (value: unknown): value is string => typeof value === 'string' && /^[a-zA-Z0-9_-]{8,80}$/.test(value);
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);

/** Each instance belongs in a separately opened worker context; it is not proof of Forge independence. */
export function attachWorker(port: ChannelPort, slot: Slot, session: string, dispatch: Invocation): () => void {
  if (!id(session) || !['worker-a', 'worker-b'].includes(slot)) throw new Error('INVALID_SESSION');
  const seen = new Set<string>();
  return port.listen(message => {
    if (!object(message)) return;
    if (message.kind === 'discover' && id(message.coordinator)) {
      port.post({ kind: 'ready', coordinator: message.coordinator, slot, session });
      return;
    }
    if (message.kind !== 'call' || message.session !== session || !id(message.coordinator) || !id(message.request) || !object(message.command) || message.command.worker !== slot) return;
    const request = message.request;
    const coordinator = message.coordinator;
    if (seen.has(request) || seen.size >= 1024) return;
    seen.add(request);
    void Promise.resolve().then(() => dispatch(message.command as WorkerCommand)).then(
      result => port.post({ kind: 'result', coordinator, session, request, ok: true, result }),
      () => port.post({ kind: 'result', coordinator, session, request, ok: false }),
    ).catch(() => { /* A lost reply leaves the outcome unknown; never retry here. */ });
  });
}

/** A lost or malformed response rejects; no retry or cleanup is performed here. */
export function createCoordinator(port: ChannelPort, coordinator: string, sessions: Record<Slot, string>, nextId: () => string, timeoutMs = 15000) {
  if (!id(coordinator) || !id(sessions['worker-a']) || !id(sessions['worker-b']) || sessions['worker-a'] === sessions['worker-b'] || !Number.isSafeInteger(timeoutMs) || timeoutMs < 1) throw new Error('INVALID_SESSIONS');
  let closed = false;
  const issued = new Set<string>();
  const pending = new Map<string, { session: string; resolve: (result: Awaited<ReturnType<Invocation>>) => void; reject: (error: Error) => void; timer: ReturnType<typeof setTimeout> }>();
  const unlisten = port.listen(message => {
    if (!object(message) || message.kind !== 'result' || message.coordinator !== coordinator || !id(message.request)) return;
    const entry = pending.get(message.request);
    if (!entry || entry.session !== message.session) return;
    pending.delete(message.request); clearTimeout(entry.timer);
    if (message.ok === true && object(message.result)) entry.resolve(message.result);
    else entry.reject(new Error('WORKER_FAILED'));
  });
  const send = (slot: Slot): Invocation => async command => {
    if (closed) throw new Error('COORDINATOR_CLOSED');
    if (!command || command.worker !== slot) throw new Error('INVALID_WORKER');
    const request = nextId();
    if (!id(request) || issued.has(request) || issued.size >= 1024) throw new Error('INVALID_REQUEST');
    issued.add(request);
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { pending.delete(request); reject(new Error('WORKER_TIMEOUT')); }, timeoutMs);
      pending.set(request, { session: sessions[slot], resolve, reject, timer });
      try { port.post({ kind: 'call', coordinator, session: sessions[slot], request, command }); }
      catch { clearTimeout(timer); pending.delete(request); reject(new Error('CHANNEL_FAILED')); }
    });
  };
  return {
    a: send('worker-a'), b: send('worker-b'),
    close() { if (closed) return; closed = true; unlisten(); for (const entry of pending.values()) { clearTimeout(entry.timer); entry.reject(new Error('COORDINATOR_CLOSED')); } pending.clear(); },
  };
}
