import assert from 'node:assert/strict';
import { inspectIntegration, type IntegrationPort } from '../../src/backend/gd02/integration.ts';
import { runExperiment, type ConditionalStore, type RecordState } from '../../src/backend/gd02/experiment.ts';
import { forgeExperimentStore } from '../../src/backend/gd02/forge-store.ts';
import { forgeIntegrationPort } from '../../src/backend/gd02/forge-integration.ts';
import { authorizeExperiment } from '../../src/backend/gd02/authorization.ts';
import { wireForgeSdk } from '../../src/backend/gd02/sdk-wiring.ts';
import { runWorkerCommand } from '../../src/backend/gd02/worker-endpoint.ts';
import { createGd02Handlers } from '../../src/backend/gd02/handlers.ts';
import { loadExperimentPolicy } from '../../src/backend/gd02/server-policy.ts';
import { verifyTwoInvocations, type Invocation } from '../../src/backend/gd02/two-invocation-driver.ts';
import { runHeldTimeoutProbe, runTimeoutProbe } from '../../src/backend/gd02/timeout-probe.ts';
import { reconcileHeldProbe } from '../../src/backend/gd02/held-recovery.ts';

const context = { accountId: 'test-user', cloudId: 'test-cloud', installContext: 'test-install', extension: { project: { id: '123' } } };
const calls: string[] = [];
const port: IntegrationPort = {
  async permissions(project) { calls.push(`permissions:${project}`); return { browse: true, create: true, administer: false }; },
  async issueTypes(project, start) { calls.push(`types:${project}:${start}`); return { startAt: start, total: 2, values: [{ id: start ? '2' : '1', subtask: start === 1 }] }; },
  async fields(project, type, start) { calls.push(`fields:${project}:${type}:${start}`); return { startAt: start, total: 2, values: [{ fieldId: start ? 'description' : 'summary', required: true }] }; },
  async confluencePage() { throw new Error('access denied; secret content should not escape'); },
};
const result = await inspectIntegration(context, port, '42');
assert.deepEqual(result.types, [{ id: '1', requiredFields: ['summary', 'description'] }]);
assert.equal(result.confluence, 'UNAVAILABLE');
assert.equal(result.handoffEnabled, false);
assert.deepEqual(calls, ['permissions:123', 'types:123:0', 'types:123:1', 'fields:123:1:0', 'fields:123:1:1']);
let clock = 0;
const timedResult = await inspectIntegration(context, port, undefined, () => ++clock);
assert.deepEqual(timedResult.durationsMs, {
  jiraPermissions: 1,
  'jiraIssueTypes:0': 1,
  'jiraIssueTypes:1': 1,
  'jiraFields:1:0': 1,
  'jiraFields:1:1': 1,
});
await assert.rejects(() => inspectIntegration({ ...context, extension: { project: { id: 'invalid' } } }, port), /MISSING_TRUSTED_CONTEXT/);
await assert.rejects(() => inspectIntegration(context, port, '../bad'), /INVALID_PAGE_ID/);
await assert.rejects(() => inspectIntegration(context, { ...port, async issueTypes(_p, start) { return { startAt: start, total: 1, values: [] }; } }), /STALLED_PAGINATION/);
const deniedCalls: string[] = [];
const denied = await inspectIntegration(context, { ...port, async permissions() { return { browse: false, create: false, administer: false }; }, async confluencePage() { deniedCalls.push('read'); return { status: 'current', version: 1 }; } }, '42');
assert.equal(denied.confluence, 'NOT_REQUESTED');
assert.deepEqual(deniedCalls, []);
const consentError = new Error('authorization required');
consentError.name = 'NEEDS_AUTHENTICATION_ERR';
await assert.rejects(() => inspectIntegration(context, { ...port, async confluencePage() { throw consentError; } }, '42'), error => error === consentError);
const paths: string[] = [];
const route = (parts: TemplateStringsArray, ...values: (string | number)[]) => parts.reduce((text, part, index) => text + part + (index < values.length ? encodeURIComponent(String(values[index])) : ''), '');
const response = (data: unknown) => ({ ok: true, status: 200, async json() { return data; } });
const api = {
  async requestJira(path: unknown) { const url = String(path); paths.push(url); if (url.includes('mypermissions')) return response({ permissions: { BROWSE_PROJECTS: { havePermission: true }, CREATE_ISSUES: { havePermission: true }, ADMINISTER_PROJECTS: { havePermission: false } } }); if (url.includes('/issuetypes/')) return response({ startAt: 0, total: 1, fields: [{ fieldId: 'summary', required: true }] }); return response({ startAt: 0, total: 1, issueTypes: [{ id: '1', subtask: false }] }); },
  async requestConfluence(path: unknown) { paths.push(String(path)); return response({ status: 'current', version: { number: 1 }, body: 'private fixture: never returned' }); },
};
const liveShape = await inspectIntegration(context, forgeIntegrationPort(api, route), '42');
assert.equal(liveShape.confluence, 'ACCESSIBLE');
assert.deepEqual(liveShape.types, [{ id: '1', requiredFields: ['summary'] }]);
assert.equal(JSON.stringify(liveShape).includes('private fixture'), false);
assert.equal(paths.length, 4);
const pagedPaths: string[] = [];
const pagedApi = {
  ...api,
  async requestJira(path: unknown) {
    const url = String(path);
    pagedPaths.push(url);
    assert.match(url, /maxResults=1/);
    const offset = Number(new URL(`https://example.invalid${url}`).searchParams.get('startAt'));
    if (url.includes('/issuetypes/')) return response({ startAt: offset, total: 2, fields: [{ fieldId: offset ? 'description' : 'summary', required: true }] });
    return response({ startAt: offset, total: 2, issueTypes: [{ id: String(offset + 1), subtask: offset === 1 }] });
  },
};
const smallPages = forgeIntegrationPort(pagedApi, route, 1);
assert.equal((await smallPages.issueTypes('123', 1)).values[0].id, '2');
assert.equal((await smallPages.fields('123', '1', 1)).values[0].fieldId, 'description');
assert.equal(pagedPaths.length, 2);
assert.throws(() => forgeIntegrationPort(api, route, 0), /INVALID_PAGE_SIZE/);

// Deterministic in-memory double; it is not evidence of Forge atomicity or independent processes.
class MemoryStore implements ConditionalStore {
  map = new Map<string, RecordState>();
  async get(key: string) { return this.map.get(key); }
  async createIfAbsent(key: string, value: RecordState) { if (this.map.has(key)) return false; this.map.set(key, value); return true; }
  async transition(key: string, expected: RecordState, next: RecordState) { if (JSON.stringify(this.map.get(key)) !== JSON.stringify(expected)) return false; this.map.set(key, next); return true; }
  async deleteIfCurrent(key: string, expected: RecordState) { if (JSON.stringify(this.map.get(key)) !== JSON.stringify(expected)) return false; this.map.delete(key); return true; }
}
const store = new MemoryStore();
const experiment = await runExperiment(store, 'gd02-test-local', 'abcdefgh');
assert.deepEqual(experiment, { creation: true, conditionalTransition: true, competingReconciliation: true, interruptedWorker: 'UNVERIFIED', deletion: true, cleanup: true });
assert.equal(store.map.size, 0);
await assert.rejects(() => runExperiment(store, 'production', 'abcdefgh'), /INVALID_TEST_SCOPE/);
const broken = new MemoryStore();
broken.createIfAbsent = async () => true;
assert.equal((await runExperiment(broken, 'gd02-test-local', 'abcdefgh')).creation, false);
const trace: unknown[] = [];
const sdk = {
  entity(name: string) { trace.push(['entity', name]); return { async get() { return undefined; }, async set(_key: string, _value: RecordState, options: { keyPolicy: 'FAIL_IF_EXISTS' }) { trace.push(options); } }; },
  transact() { return { set(_key: string, _value: RecordState, options: unknown) { trace.push(options); return this; }, delete(_key: string, options: unknown) { trace.push(options); return this; }, async execute() { trace.push('execute'); } }; },
};
const forge = forgeExperimentStore(sdk, expected => ({ exact: expected }), () => false);
const expected: RecordState = { revision: 1, state: 'HELD', owner: 'worker-a' };
assert.equal(await forge.createIfAbsent('test', expected), true);
assert.equal(await forge.transition('test', expected, { ...expected, revision: 2 }), true);
assert.equal(await forge.deleteIfCurrent('test', expected), true);
assert.deepEqual(trace, [['entity', 'gd02-experiment'], { keyPolicy: 'FAIL_IF_EXISTS' }, { entityName: 'gd02-experiment', conditions: { exact: expected } }, 'execute', { entityName: 'gd02-experiment', conditions: { exact: expected } }, 'execute']);
const failedSdk = { ...sdk, entity() { return { async get() { return undefined; }, async set() { throw new Error('network'); } }; } };
await assert.rejects(() => forgeExperimentStore(failedSdk, () => ({}), () => false).createIfAbsent('test', expected), /network/);
const policy = { enabled: true, cloudId: 'test-cloud', installation: 'test-install', installationId: 'installation-id', projectId: '123', environmentId: 'dev-env', administratorAccountId: 'test-user', prefix: 'gd02-test-local' };
const adminContext = { ...context, environmentType: 'DEVELOPMENT', environmentId: 'dev-env', installation: { ari: { installationId: 'installation-id' } } };
const admin = async () => ({ browse: true, administer: true });
assert.equal(loadExperimentPolicy({}), null);
assert.equal(loadExperimentPolicy({ GD02_EXPERIMENT_ENABLED: 'false' }), null);
assert.throws(() => loadExperimentPolicy({ GD02_EXPERIMENT_ENABLED: 'true' }), /INVALID_EXPERIMENT_POLICY/);
const loadedPolicy = loadExperimentPolicy({ GD02_EXPERIMENT_ENABLED: 'true', GD02_CLOUD_ID: 'test-cloud', GD02_INSTALL_CONTEXT: 'test-install', GD02_INSTALLATION_ID: 'installation-id', GD02_PROJECT_ID: '123', GD02_ENVIRONMENT_ID: 'dev-env', GD02_ADMIN_ACCOUNT_ID: 'test-user', GD02_TEST_PREFIX: 'gd02-test-local' });
assert.deepEqual(loadedPolicy, policy);
assert.equal(Object.isFrozen(loadedPolicy), true);
assert.deepEqual(await authorizeExperiment(adminContext, policy, admin), { projectId: '123', prefix: 'gd02-test-local' });
const timeoutEvents: string[] = [];
assert.deepEqual(await runTimeoutProbe(adminContext, policy, admin, async () => {}, event => timeoutEvents.push(event)), { completed: true });
assert.deepEqual(timeoutEvents, ['gd02_timeout_probe_start', 'gd02_timeout_probe_complete']);
await assert.rejects(() => runTimeoutProbe({ ...adminContext, accountId: 'other' }, policy, admin, async () => { throw new Error('wait must not run'); }, () => {}), /EXPERIMENT_DENIED/);
const heldProbeStore = new MemoryStore();
const heldEvents: string[] = [];
assert.deepEqual(await runHeldTimeoutProbe(adminContext, policy, admin, heldProbeStore, 'heldtest1', async () => {}, event => heldEvents.push(event)), { completed: true });
assert.deepEqual(heldEvents, ['gd02_held_probe_created', 'gd02_held_probe_complete']);
assert.equal(heldProbeStore.map.size, 1);
await assert.rejects(() => runHeldTimeoutProbe(adminContext, policy, admin, heldProbeStore, 'heldtest1', async () => {}, () => {}), /HELD_PROBE_NOT_CREATED/);
await assert.rejects(() => runHeldTimeoutProbe({ ...adminContext, accountId: 'other' }, policy, admin, heldProbeStore, 'heldtest2', async () => {}, () => {}), /EXPERIMENT_DENIED/);
assert.equal(heldProbeStore.map.size, 1);
const heldA: Invocation = command => runWorkerCommand(adminContext, policy, admin, heldProbeStore, command);
const heldB: Invocation = command => runWorkerCommand(adminContext, policy, admin, heldProbeStore, command);
assert.equal(await reconcileHeldProbe(heldA, heldB, 'heldtest1'), true);
assert.equal(heldProbeStore.map.size, 0);
assert.equal(await reconcileHeldProbe(heldA, heldB, 'heldtest2'), false);
const uncertainStore = new MemoryStore();
await assert.rejects(() => runHeldTimeoutProbe(adminContext, policy, admin, uncertainStore, 'heldtest3', async () => { throw new Error('interrupted'); }, () => {}), /interrupted/);
assert.equal(uncertainStore.map.size, 1, 'interruption must leave the hold for explicit review');
const recoveryCalls: string[] = [];
const uncertainRecovery: Invocation = async c => {
  recoveryCalls.push(c.action);
  if (c.action === 'read') return { state: { revision: 1, state: 'HELD', owner: 'worker-a' } };
  throw new Error('uncertain transition');
};
await assert.rejects(() => reconcileHeldProbe(uncertainRecovery, async () => { throw new Error('unexpected'); }, 'heldtest3'), /uncertain transition/);
assert.deepEqual(recoveryCalls, ['read', 'markUnknown'], 'uncertain recovery must stop without deletion or retry');
for (const bad of [{ ...adminContext, environmentType: 'PRODUCTION' }, { ...adminContext, actorAccountId: 'impersonator' }, { ...adminContext, accountId: 'other' }, { ...adminContext, environmentId: 'other' }, { ...adminContext, installation: { ari: { installationId: 'other' } } }, { ...adminContext, extension: { project: { id: '456' } } }]) await assert.rejects(() => authorizeExperiment(bad, policy, admin), /EXPERIMENT_DENIED/);
await assert.rejects(() => authorizeExperiment(adminContext, { ...policy, enabled: false }, admin), /EXPERIMENT_DENIED/);
await assert.rejects(() => authorizeExperiment(adminContext, policy, async () => ({ browse: true, administer: false })), /EXPERIMENT_DENIED/);
const endpointStore = new MemoryStore();
const command = { nonce: 'abcdefgh', worker: 'worker-a' as const, action: 'create' as const };
await assert.rejects(() => runWorkerCommand({ ...adminContext, accountId: 'other' }, policy, admin, endpointStore, command), /EXPERIMENT_DENIED/);
await assert.rejects(() => runWorkerCommand(adminContext, policy, admin, endpointStore, { ...command, nonce: '../bad' }), /INVALID_EXPERIMENT_COMMAND/);
await assert.rejects(() => runWorkerCommand(adminContext, policy, admin, endpointStore, { ...command, nonce: 12345678 } as unknown as typeof command), /INVALID_EXPERIMENT_COMMAND/);
assert.equal(endpointStore.map.size, 0);
assert.deepEqual(await runWorkerCommand(adminContext, policy, admin, endpointStore, command), { applied: true });
assert.ok(endpointStore.map.has('gd02-test-local-abcdefgh'));
const guardedStore = new MemoryStore();
const handlers = createGd02Handlers({ ...policy, enabled: false }, () => ({ integration: port, store: guardedStore }));
await assert.rejects(() => handlers.worker(adminContext, command), /EXPERIMENT_DENIED/);
assert.equal(guardedStore.map.size, 0);
const driverStore = new MemoryStore();
let invocationsA = 0;
let invocationsB = 0;
const invokeA: Invocation = async command => { invocationsA++; return runWorkerCommand(adminContext, policy, admin, driverStore, command); };
const invokeB: Invocation = async command => { invocationsB++; return runWorkerCommand(adminContext, policy, admin, driverStore, command); };
assert.deepEqual(await verifyTwoInvocations(invokeA, invokeB, 'abcdefgh'), { exclusiveCreation: true, staleTransitionRejected: true, competingReconciliation: true, staleDeletionRejected: true, deletion: true, lateTransitionRejected: true, cleanup: true, interruption: 'UNVERIFIED', independentInvocations: 'REQUIRES_EXTERNAL_EVIDENCE' });
assert.ok(invocationsA > 0 && invocationsB > 0);
assert.equal(driverStore.map.size, 0);
await assert.rejects(() => verifyTwoInvocations(invokeA, invokeA, 'abcdefgh'), /INVALID_VERIFICATION_INPUT/);
await assert.rejects(() => verifyTwoInvocations(invokeA, async () => ({}), 'abcdefgh'), /INVALID_WORKER_RESPONSE/);
let uncertainActions = 0;
await assert.rejects(() => verifyTwoInvocations(async () => { uncertainActions++; throw new Error('transport unavailable'); }, async () => { uncertainActions++; return { applied: true }; }, 'abcdefgh'), /transport unavailable/);
assert.equal(uncertainActions, 2, 'uncertain writes must not trigger retries or cleanup');
class Filter { clauses: unknown[] = []; and(attribute: string, condition: unknown) { this.clauses.push([attribute, condition]); return this; } }
const wired = wireForgeSdk({ asUser: () => api, route, kvs: sdk, Filter, FilterConditions: { equalTo: value => ({ equalTo: value }) }, isConditionFailure: () => false });
await wired.store.transition('test', expected, { ...expected, revision: 2 });
const lastOptions = trace.at(-2) as unknown as { conditions: Filter };
assert.deepEqual(lastOptions.conditions.clauses, [['revision', { equalTo: 1 }], ['state', { equalTo: 'HELD' }], ['owner', { equalTo: 'worker-a' }]]);
console.log('GD-02 integration, authorization and SDK-shaped bindings passed with local doubles; Forge behavior remains unverified.');
