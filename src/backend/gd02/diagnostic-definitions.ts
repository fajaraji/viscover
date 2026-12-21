import { makeResolver } from '@forge/resolver';
import { getAppContext } from '@forge/api';
import { getCapabilities } from '../capabilities';
import { trustedResolverContext } from './trusted-context';
import { loadReadPolicy, inspectGuarded } from './read-guard';
import { createForgeRuntime } from './forge-runtime';
import { candidateWorker } from './candidate-binding';
import type { WorkerCommand } from './worker-endpoint';
import { rethrowConsentRequired } from './consent';
import type { IntegrationResult } from './integration';
import { policyFromForgeEnvironment } from './forge-policy-source';
import { runHeldTimeoutProbe, runTimeoutProbe } from './timeout-probe';

type DiagnosticDefinitions = {
  getCapabilities: () => ReturnType<typeof getCapabilities>;
  gd02Inspect: () => IntegrationResult;
  gd02WorkerReviewOnly: (command: WorkerCommand) => Awaited<ReturnType<typeof candidateWorker>>;
  gd02TimeoutProbe: () => { completed: boolean };
  gd02HeldTimeoutProbe: (payload: { nonce: string }) => { completed: boolean };
};
export const diagnosticHandler = makeResolver<DiagnosticDefinitions>({
getCapabilities: () => getCapabilities(),
// These diagnostics remain inert unless their independent server-owned policies are enabled.
gd02Inspect: async ({ context }) => {
  try {
    const policy = loadReadPolicy(process.env);
    if (!policy) throw new Error('READ_DISABLED');
    return await inspectGuarded(trustedResolverContext(context, getAppContext()), policy, createForgeRuntime(1).integration);
  } catch (error) {
    rethrowConsentRequired(error);
    const allowed = new Set(['READ_DISABLED', 'INVALID_READ_POLICY', 'INVALID_TRUSTED_CONTEXT', 'READ_DENIED_POLICY', 'READ_DENIED_ENVIRONMENT', 'READ_DENIED_ACCOUNT', 'READ_DENIED_SITE', 'READ_DENIED_INSTALLATION', 'READ_DENIED_PROJECT', 'MISSING_TRUSTED_CONTEXT', 'ATLASSIAN_HTTP_401', 'ATLASSIAN_HTTP_403', 'ATLASSIAN_HTTP_404']);
    console.info('gd02_read_status', error instanceof Error && allowed.has(error.message) ? error.message : 'OTHER');
    throw new Error('GD02_READ_FAILED');
  }
},
gd02WorkerReviewOnly: async ({ context, payload }) => {
  try {
    return await candidateWorker(trustedResolverContext(context, getAppContext()), payload as WorkerCommand);
  } catch (error) {
    rethrowConsentRequired(error);
    throw new Error('GD02_WORKER_FAILED');
  }
},
gd02TimeoutProbe: async ({ context }) => {
  const policy = policyFromForgeEnvironment();
  if (!policy) throw new Error('GD02_PROBE_DISABLED');
  const runtime = createForgeRuntime();
  return runTimeoutProbe(trustedResolverContext(context, getAppContext()), policy,
    projectId => runtime.integration.permissions(projectId),
    () => new Promise(resolve => setTimeout(resolve, 35000)),
    event => console.info(event));
},
gd02HeldTimeoutProbe: async ({ context, payload }) => {
  const policy = policyFromForgeEnvironment();
  if (!policy) throw new Error('GD02_PROBE_DISABLED');
  const runtime = createForgeRuntime();
  return runHeldTimeoutProbe(trustedResolverContext(context, getAppContext()), policy,
    projectId => runtime.integration.permissions(projectId), runtime.store, payload?.nonce,
    () => new Promise(resolve => setTimeout(resolve, 35000)),
    event => console.info(event));
},
});
