import assert from 'node:assert/strict';
import { handler } from '../../src/backend/index.ts';
import { invoke } from '../integration/mock-bridge.ts';
import type { Capabilities, Result } from '../../src/shared/contracts.ts';

const local = invoke('getCapabilities', {});
const resolver = await handler({ call: { functionKey: 'getCapabilities', payload: {} }, context: {} }) as Result<Capabilities>;
assert.equal(local.ok, true);
assert.equal(resolver.ok, true);
if (!local.ok || !resolver.ok) throw new Error('CAPABILITY_RESULT_INVALID');
for (const flag of ['canRead', 'canCreate', 'canReconcile', 'confluenceAvailable', 'handoffEnabled'] as const) {
  assert.equal(resolver.data[flag], false, `${flag} must fail closed`);
  assert.equal(local.data[flag], resolver.data[flag], `${flag} must agree across mock and resolver`);
}
assert.ok(local.data.guidance.length > 0);
assert.ok(resolver.data.guidance.length > 0);
for (const functionKey of ['createIssue', 'reserveManualHandoff', 'reconcileHandoff', 'gd02Inspect', 'gd02WorkerReviewOnly', 'gd02TimeoutProbe', 'gd02HeldTimeoutProbe']) {
  await assert.rejects(() => handler({ call: { functionKey, payload: {} }, context: {} }), /no definition/i);
}
console.log('GD-02 mock and resolver capability contract passed locally; live handoffs remain disabled.');
