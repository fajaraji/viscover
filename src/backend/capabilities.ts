import type { Capabilities, Result } from '../shared/contracts.ts';

/** Fail closed until Jira permissions and conditional storage are verified. */
export function getCapabilities(): Result<Capabilities> {
  return { ok: true, data: {
    canRead: false, canCreate: false, canReconcile: false,
    confluenceAvailable: false, handoffEnabled: false,
    guidance: ['Capabilities are not yet verified. Handoffs are disabled.'],
  } };
}
