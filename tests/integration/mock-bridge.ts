import { CONTRACT_VERSION, type Operations, type Result } from '../../src/shared/contracts.ts';

/** Offline-only stub. It never grants access or simulates a successful write. */
export function invoke<K extends keyof Operations>(operation: K, _input: Operations[K]['input']): Result<Operations[K]['output']> {
  if (operation === 'getCapabilities') {
    return { ok: true, data: { canRead: false, canCreate: false, canReconcile: false, confluenceAvailable: false, handoffEnabled: false, guidance: ['Offline mock; no integration is connected.'] } as Operations[K]['output'] };
  }
  return { ok: false, error: { code: 'OFFLINE_UNIMPLEMENTED', message: 'Operation unavailable in the offline mock.', recovery: 'Use the appropriate implementation when available.', effects: 'No write occurred.', retryLimit: 0, traceId: 'offline', contractVersion: CONTRACT_VERSION } };
}
