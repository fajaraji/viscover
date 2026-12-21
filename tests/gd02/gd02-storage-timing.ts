import assert from 'node:assert/strict';
import { withStorageTiming } from '../../src/backend/gd02/storage-timing.ts';
import type { ConditionalStore, RecordState } from '../../src/backend/gd02/experiment.ts';

const state: RecordState = { revision: 1, state: 'HELD', owner: 'worker-a' };
const privateKey = 'private-key';
const logs: unknown[] = [];
let clock = 0;
const store: ConditionalStore = {
  async get() { return state; },
  async createIfAbsent() { return true; },
  async transition() { throw new Error('private error'); },
  async deleteIfCurrent() { return false; },
};
const timed = withStorageTiming(store, event => logs.push(event), () => ++clock);
assert.equal(await timed.createIfAbsent(privateKey, state), true);
assert.deepEqual(await timed.get(privateKey), state);
assert.equal(await timed.deleteIfCurrent(privateKey, state), false);
await assert.rejects(() => timed.transition(privateKey, state, state), /private error/);
assert.deepEqual(logs, [
  { event: 'gd02_storage_start', operation: 'create' },
  { event: 'gd02_storage_duration', operation: 'create', durationMs: 1 },
  { event: 'gd02_storage_start', operation: 'get' },
  { event: 'gd02_storage_duration', operation: 'get', durationMs: 1 },
  { event: 'gd02_storage_start', operation: 'delete' },
  { event: 'gd02_storage_duration', operation: 'delete', durationMs: 1 },
  { event: 'gd02_storage_start', operation: 'transition' },
  { event: 'gd02_storage_duration', operation: 'transition', durationMs: 1 },
]);
assert.equal(JSON.stringify(logs).includes(privateKey), false);
assert.equal(JSON.stringify(logs).includes('private error'), false);
const brokenSink = withStorageTiming(store, () => { throw new Error('sink unavailable'); }, () => ++clock);
assert.equal(await brokenSink.createIfAbsent(privateKey, state), true);
await assert.rejects(() => brokenSink.transition(privateKey, state, state), /private error/);
console.log('GD-02 per-operation storage timing passed with a local double; live timings are unverified.');
