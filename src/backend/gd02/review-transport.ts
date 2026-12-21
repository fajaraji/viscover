import type { Invocation } from './two-invocation-driver.ts';
import type { WorkerCommand } from './worker-endpoint.ts';

const WORKER_KEY = 'gd02WorkerReviewOnly';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type ProbeEnvelope = { probeToken: string; result: Awaited<ReturnType<Invocation>> };

/** Candidate only: worker key is intentionally not registered or exposed in UI. */
export function reviewTransports(dispatch: (key: string, command: WorkerCommand) => Promise<unknown>, recordToken: (token: string) => void): [Invocation, Invocation] {
  const send: Invocation = async command => {
    const response = await dispatch(WORKER_KEY, command);
    if (!response || typeof response !== 'object' || Array.isArray(response)) throw new Error('INVALID_WORKER_ENVELOPE');
    const envelope = ('body' in response ? response.body : response) as Partial<ProbeEnvelope> | undefined;
    if (!envelope || typeof envelope.probeToken !== 'string' || !uuid.test(envelope.probeToken) || !envelope.result || typeof envelope.result !== 'object' || Array.isArray(envelope.result)) throw new Error('INVALID_WORKER_ENVELOPE');
    recordToken(envelope.probeToken);
    return envelope.result;
  };
  return [command => send(command), command => send(command)];
}
