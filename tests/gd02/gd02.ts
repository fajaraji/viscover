import { getCapabilities } from '../../src/backend/capabilities.ts';
import assert from 'node:assert/strict';

const result = getCapabilities();
assert.equal(result.ok, true);
if (result.ok) {
  assert.equal(result.data.canRead, false);
  assert.equal(result.data.canCreate, false);
  assert.equal(result.data.canReconcile, false);
  assert.equal(result.data.confluenceAvailable, false);
  assert.equal(result.data.handoffEnabled, false);
}
console.log('GD-02 local fail-closed capability check passed; no Forge integration exercised.');
