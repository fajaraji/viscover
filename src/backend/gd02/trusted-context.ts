import type { ExperimentContext } from './authorization.ts';

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('INVALID_TRUSTED_CONTEXT');
  return value as Record<string, unknown>;
}
function optionalString(value: unknown): string | undefined { return typeof value === 'string' && value ? value : undefined; }

/** Only call with resolver-supplied context and getAppContext(), never with browser payload. */
export function trustedResolverContext(raw: unknown, app: unknown): ExperimentContext {
  const context = record(raw);
  const extension = record(context.extension);
  const project = record(extension.project);
  const runtime = record(app);
  const environment = record(runtime.environmentAri);
  const installation = record(runtime.installationAri);
  if (context.actorAccountId !== undefined && typeof context.actorAccountId !== 'string') throw new Error('INVALID_TRUSTED_CONTEXT');
  return {
    accountId: optionalString(context.accountId),
    actorAccountId: optionalString(context.actorAccountId),
    cloudId: optionalString(context.cloudId),
    installContext: optionalString(context.installContext),
    extension: { project: { id: optionalString(project.id) } },
    environmentType: optionalString(runtime.environmentType),
    environmentId: optionalString(environment.environmentId),
    installation: { ari: { installationId: optionalString(installation.installationId) } },
  };
}
