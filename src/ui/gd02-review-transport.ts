import { invoke } from '@forge/bridge';
import { reviewTransports } from '../backend/gd02/review-transport.ts';
import type { WorkerCommand } from '../backend/gd02/worker-endpoint.ts';

/** Not connected to the UI; use only after explicit review of the live experiment. */
export function forgeReviewTransports(recordToken: (token: string) => void) {
  return reviewTransports((key: string, command: WorkerCommand) => invoke(key, command), recordToken);
}
