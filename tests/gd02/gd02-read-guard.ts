import assert from 'node:assert/strict';
import { loadReadPolicy, inspectGuarded } from '../../src/backend/gd02/read-guard.ts';
import { trustedResolverContext } from '../../src/backend/gd02/trusted-context.ts';
import type { IntegrationPort } from '../../src/backend/gd02/integration.ts';

const config = { GD02_READ_ENABLED: 'true', GD02_CLOUD_ID: 'cloud', GD02_INSTALL_CONTEXT: 'install', GD02_INSTALLATION_ID: 'installation', GD02_PROJECT_ID: '123', GD02_ENVIRONMENT_ID: 'env', GD02_ADMIN_ACCOUNT_ID: 'admin', GD02_READER_ACCOUNT_ID: 'reader', GD02_CONFLUENCE_PAGE_ID: '42' };
assert.equal(loadReadPolicy({}), null);
assert.throws(() => loadReadPolicy({ GD02_READ_ENABLED: 'true' }), /INVALID_READ_POLICY/);
const policy = loadReadPolicy(config)!;
const requestContext = { accountId: 'reader', cloudId: 'cloud', installContext: 'install', extension: { project: { id: '123' } } };
const runtime = { environmentType: 'DEVELOPMENT', environmentAri: { environmentId: 'env' }, installationAri: { installationId: 'installation' } };
const context = trustedResolverContext(requestContext, runtime);
let requests = 0;
const port: IntegrationPort = {
  async permissions() { requests++; return { browse: true, create: false, administer: false }; },
  async issueTypes() { throw new Error('unexpected'); },
  async fields() { throw new Error('unexpected'); },
  async confluencePage(id) { requests++; assert.equal(id, '42'); return { status: 'current', version: 1 }; },
};
assert.equal((await inspectGuarded(context, policy, port)).confluence, 'ACCESSIBLE');
assert.equal(requests, 2);
for (const bad of [
  { ...context, accountId: 'other' }, { ...context, cloudId: 'other' },
  { ...context, installContext: 'other' }, { ...context, environmentType: 'PRODUCTION' },
  { ...context, environmentId: 'other' }, { ...context, installation: { ari: { installationId: 'other' } } },
  { ...context, actorAccountId: 'impersonator' }, { ...context, extension: { project: { id: '456' } } },
]) {
  await assert.rejects(() => inspectGuarded(bad, policy, port), /READ_DENIED/);
}
assert.equal(requests, 2, 'denied requests must not reach the API');
const admin = trustedResolverContext({ ...requestContext, accountId: 'admin' }, runtime);
assert.equal((await inspectGuarded(admin, policy, port)).confluence, 'NOT_REQUESTED');
assert.equal(requests, 3, 'admin read must not read the ordinary user page');
assert.throws(() => trustedResolverContext({ ...requestContext, extension: null }, runtime), /INVALID_TRUSTED_CONTEXT/);
assert.throws(() => trustedResolverContext({ ...requestContext, actorAccountId: {} }, runtime), /INVALID_TRUSTED_CONTEXT/);
console.log('GD-02 read policy and trusted-context mapping passed with local doubles; live Forge context remains unverified.');
