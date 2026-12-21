import { createHash } from 'node:crypto';
import { inspectIntegration, type IntegrationPort } from '../gd02/integration.ts';
import { rethrowConsentRequired } from '../gd02/consent.ts';
import { trustedResolverContext } from '../gd02/trusted-context.ts';
import { buildBrief } from '../../domain/brief.ts';
import type { Scope } from '../gd04/local-store.ts';

type ReadBrief = (scope: Scope) => Promise<Parameters<typeof buildBrief>[0]>;
const allowed = new Set(['summary','description','project','issuetype']);
const unavailable = { status: 'UNAVAILABLE', reason: 'Refresh Jira permissions and issue fields before previewing.', handoffEnabled: false } as const;
const denied = { status: 'DENIED', reason: 'Check your project and source access.', handoffEnabled: false } as const;

export function adf(fields: Record<string,string>) {
  return {
    type: 'doc', version: 1,
    content: Object.entries(fields).map(([label,value]) => ({
      type: 'paragraph', content: [
        { type: 'text', text: label + ': ', marks: [{ type: 'strong' }] },
        { type: 'text', text: value }
      ]
    }))
  } as const;
}

export function computePreviewHash(binding: { reviewHash: string; generation: number } | undefined, preview: unknown): string {
  return createHash('sha256')
    .update(JSON.stringify({ reviewHash: binding?.reviewHash ?? '', generation: binding?.generation ?? 0, preview }))
    .digest('hex');
}

// Unregistered. The server supplies the viewer-scoped port and reloads the owned run,
// latest authorized evidence, counts and review. Never accept a client-built brief.
export async function previewIssue(context: unknown, app: unknown, port: IntegrationPort,
  typeId: string, readBrief: ReadBrief, timeoutMs = 8000, binding?: { reviewHash: string; generation: number }) {
  let trusted;
  try { trusted = trustedResolverContext(context, app); } catch { return denied; }
  const userId = trusted.accountId;
  const projectId = trusted.extension?.project?.id;
  const installationId = trusted.installation?.ari?.installationId;
  if (!userId || trusted.actorAccountId || !projectId || !/^\d+$/.test(projectId) ||
      !installationId || !trusted.cloudId || !trusted.installContext) return denied;

  let expired = false;
  function guard() { if (expired) throw new Error('PREVIEW_TIMEOUT'); }
  const offered = new Map<string, Set<string>>();
  // Track optional fields too, so a missing description cannot silently drop the brief.
  const metadata: IntegrationPort = {
    permissions: id => port.permissions(id),
    issueTypes: (id,start) => { guard(); return port.issueTypes(id,start); },
    fields: async (id,type,start) => {
      guard();
      const page = await port.fields(id,type,start);
      const ids = offered.get(type) ?? new Set<string>();
      for (const field of page.values) {
        if (!field.fieldId || ids.has(field.fieldId) || typeof field.required !== 'boolean')
          throw new Error('INVALID_METADATA');
        ids.add(field.fieldId);
      }
      offered.set(type,ids);
      return page;
    },
    confluencePage: id => port.confluencePage(id)
  };
  const inspect = async () => {
    const info = await inspectIntegration(trusted, metadata);
    guard();
    if (info.browse !== true || info.create !== true) return denied;
    const availableTypes = info.types.filter(type => {
      const ids = offered.get(type.id);
      return ids?.has('summary') && ids.has('description') &&
        type.requiredFields.every(key => allowed.has(key));
    }).map(type => type.id);
    if (!availableTypes.includes(typeId)) return {
      status: 'UNSUPPORTED', availableTypes, handoffEnabled: false,
      reason: 'Choose a supported issue type. Manual export requires confirmation and a shared reservation. Both handoff paths are disabled.'
    } as const;
    const data = await readBrief({ userId, installationId, projectId });
    guard();
    if (data.evidence.status === 'DENIED') return denied;
    const current = await port.permissions(projectId);
    guard();
    if (current.browse !== true || current.create !== true) return denied;
    const brief = buildBrief(data);
    const preview = { project: { id: projectId }, issuetype: { id: typeId }, summary: brief.summary, description: adf(brief.fields) };
    const previewHash = computePreviewHash(binding, preview);
    return {
      status: 'PREVIEW', handoffEnabled: false, availableTypes, previewHash,
      audience: 'People with access to the Jira issue can read the approved wording even if source access changes.',
      preview
    } as const;
  };
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<typeof unavailable>(resolve => {
    timer = setTimeout(() => { expired = true; resolve(unavailable); }, timeoutMs);
  });
  try { return await Promise.race([inspect(), deadline]); }
  catch (error) { rethrowConsentRequired(error); return unavailable; }
  finally { clearTimeout(timer); }
}
