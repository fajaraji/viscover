import assert from 'node:assert/strict';
import { kvs, ForgeKvsAPIError } from '@forge/kvs';
import { createForgeRuntime, isKnownExperimentConflict } from '../../src/backend/gd02/forge-runtime.ts';
import type { RecordState } from '../../src/backend/gd02/experiment.ts';

const details = (status: number) => ({ status, statusText: 'fixture' });
assert.equal(isKnownExperimentConflict(new ForgeKvsAPIError(details(409), { code: 'KEY_CONFLICT', message: 'fixture' })), true);
assert.equal(isKnownExperimentConflict(new ForgeKvsAPIError(details(400), { code: 'CONDITIONAL_CHECK_FAILED', message: 'fixture' })), true);
assert.equal(isKnownExperimentConflict(new ForgeKvsAPIError(details(500), { code: 'KEY_CONFLICT', message: 'fixture' })), false);
assert.equal(isKnownExperimentConflict(new Error('network failure')), false);

// Replace the SDK methods in this process only; no network or Forge runtime is used.
const originalEntity = kvs.entity;
const originalTransact = kvs.transact;
const trace: Array<{ op: string; conditions?: { filters(): unknown[] }; keyPolicy?: string }> = [];
const record: RecordState = { revision: 1, state: 'HELD', owner: 'worker-a' };
try {
  kvs.entity = (() => ({ async get() { return record; }, async set(_key: string, _value: RecordState, options: { keyPolicy: string }) { trace.push({ op: 'create', keyPolicy: options.keyPolicy }); } })) as unknown as typeof kvs.entity;
  kvs.transact = (() => ({
    set(_key: string, _value: RecordState, options: { conditions: { filters(): unknown[] } }) { trace.push({ op: 'set', conditions: options.conditions }); return this; },
    delete(_key: string, options: { conditions: { filters(): unknown[] } }) { trace.push({ op: 'delete', conditions: options.conditions }); return this; },
    async execute() {},
  })) as unknown as typeof kvs.transact;
  const { store } = createForgeRuntime();
  assert.equal(await store.createIfAbsent('gd02-test-fixture', record), true);
  assert.deepEqual(await store.get('gd02-test-fixture'), record);
  assert.equal(await store.transition('gd02-test-fixture', record, { ...record, revision: 2 }), true);
  assert.equal(await store.deleteIfCurrent('gd02-test-fixture', record), true);
  assert.equal(trace[0].keyPolicy, 'FAIL_IF_EXISTS');
  assert.deepEqual(trace[1].conditions?.filters(), [
    { property: 'revision', condition: 'EQUAL_TO', values: [1] },
    { property: 'state', condition: 'EQUAL_TO', values: ['HELD'] },
    { property: 'owner', condition: 'EQUAL_TO', values: ['worker-a'] },
  ]);
  assert.deepEqual(trace[2].conditions?.filters(), trace[1].conditions?.filters());
  kvs.entity = (() => ({ async set() { throw new ForgeKvsAPIError(details(409), { code: 'KEY_CONFLICT', message: 'fixture' }); } })) as unknown as typeof kvs.entity;
  assert.equal(await store.createIfAbsent('gd02-test-fixture', record), false);
  kvs.entity = (() => ({ async set() { throw new Error('network failure'); } })) as unknown as typeof kvs.entity;
  await assert.rejects(() => store.createIfAbsent('gd02-test-fixture', record), /network failure/);
} finally {
  kvs.entity = originalEntity;
  kvs.transact = originalTransact;
}
console.log('GD-02 real Forge SDK wiring passed with mocked SDK transport; conflict codes require live verification.');
