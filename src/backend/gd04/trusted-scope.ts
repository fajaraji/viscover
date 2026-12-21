import { trustedResolverContext } from '../gd02/trusted-context.ts';
import type { Scope } from './local-store.ts';

// Only pass platform-supplied context and app context. This helper is not registered.
export async function authorizeTrustedScope(context: unknown, app: unknown, canBrowse: (projectId: string) => Promise<boolean>): Promise<Scope> {
  const trusted = trustedResolverContext(context, app);
  const projectId = trusted.extension?.project?.id, installationId = trusted.installation?.ari?.installationId;
  if (!trusted.accountId || trusted.actorAccountId || !projectId || !/^\d+$/.test(projectId) || !installationId || !trusted.cloudId || !trusted.installContext) throw new Error('ACCESS_DENIED');
  if (await canBrowse(projectId) !== true) throw new Error('ACCESS_DENIED');
  return { installationId, projectId, userId: trusted.accountId };
}
