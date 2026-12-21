import type { ExperimentContext } from './authorization.ts';
import { inspectIntegration, type IntegrationPort } from './integration.ts';

type ReadPolicy = Readonly<{ cloudId: string; installContext: string; installationId: string; projectId: string; environmentId: string; admin: string; reader: string; pageId: string }>;

/** Trusted deployment configuration only; caller-provided values never select access scope. */
export function loadReadPolicy(config: Readonly<Record<string, string | undefined>>): ReadPolicy | null {
  if (config.GD02_READ_ENABLED !== 'true') return null;
  const fields = ['GD02_CLOUD_ID', 'GD02_INSTALL_CONTEXT', 'GD02_INSTALLATION_ID', 'GD02_PROJECT_ID', 'GD02_ENVIRONMENT_ID', 'GD02_ADMIN_ACCOUNT_ID', 'GD02_READER_ACCOUNT_ID', 'GD02_CONFLUENCE_PAGE_ID'] as const;
  const values = fields.map(field => config[field]);
  if (values.some(value => !value || value.trim() !== value)) throw new Error('INVALID_READ_POLICY');
  const [cloudId, installContext, installationId, projectId, environmentId, admin, reader, pageId] = values as string[];
  if (!/^\d+$/.test(projectId) || !/^\d+$/.test(pageId)) throw new Error('INVALID_READ_POLICY');
  return Object.freeze({ cloudId, installContext, installationId, projectId, environmentId, admin, reader, pageId });
}

/** Resolve page solely from policy, and read it only in the designated ordinary user's context. */
export async function inspectGuarded(context: ExperimentContext, policy: ReadPolicy | null, port: IntegrationPort) {
  if (!policy) throw new Error('READ_DENIED_POLICY');
  if (context.environmentType !== 'DEVELOPMENT' || context.environmentId !== policy.environmentId) throw new Error('READ_DENIED_ENVIRONMENT');
  if (context.actorAccountId || !context.accountId || ![policy.admin, policy.reader].includes(context.accountId)) throw new Error('READ_DENIED_ACCOUNT');
  if (context.cloudId !== policy.cloudId || context.installContext !== policy.installContext) throw new Error('READ_DENIED_SITE');
  if (context.installation?.ari?.installationId !== policy.installationId) throw new Error('READ_DENIED_INSTALLATION');
  if (context.extension?.project?.id !== policy.projectId) throw new Error('READ_DENIED_PROJECT');
  return inspectIntegration(context, port, context.accountId === policy.reader ? policy.pageId : undefined);
}
