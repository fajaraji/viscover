import type { TrustedContext } from './integration.ts';

export type ExperimentContext = TrustedContext & { environmentType?: string; environmentId?: string; actorAccountId?: string; installation?: { ari?: { installationId?: string } } };
export type ExperimentPolicy = { enabled: boolean; cloudId: string; installation: string; installationId: string; projectId: string; environmentId: string; administratorAccountId: string; prefix: string };

/** Policy must come from server-side deployment configuration, never request payload. */
export async function authorizeExperiment(context: ExperimentContext, policy: ExperimentPolicy, permissions: (projectId: string) => Promise<{ browse: boolean; administer: boolean }>): Promise<{ projectId: string; prefix: string }> {
  const projectId = context.extension?.project?.id;
  if (!policy.enabled || context.environmentType !== 'DEVELOPMENT' || !context.accountId || context.actorAccountId || !context.cloudId || !context.installContext || !context.environmentId || !projectId || !/^\d+$/.test(projectId)) throw new Error('EXPERIMENT_DENIED');
  if (!policy.cloudId || !policy.installation || !policy.installationId || !policy.environmentId || !policy.administratorAccountId || context.cloudId !== policy.cloudId || context.installContext !== policy.installation || context.installation?.ari?.installationId !== policy.installationId || context.environmentId !== policy.environmentId || projectId !== policy.projectId || context.accountId !== policy.administratorAccountId || !/^gd02-test-[a-zA-Z0-9_-]{0,60}$/.test(policy.prefix)) throw new Error('EXPERIMENT_DENIED');
  const current = await permissions(projectId);
  if (current.browse !== true || current.administer !== true) throw new Error('EXPERIMENT_DENIED');
  return { projectId, prefix: policy.prefix };
}
