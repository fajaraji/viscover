import { rethrowConsentRequired } from './consent.ts';
/** Read-only GD-02 integration logic. Ports must be bound to Forge asUser APIs. */
export type TrustedContext = { accountId?: string; cloudId?: string; installContext?: string; extension?: { project?: { id?: string } } };
export type Page<T> = { values: T[]; startAt: number; total: number; isLast?: boolean };
export type IssueType = { id: string; subtask: boolean };
export type Field = { fieldId: string; required: boolean };
export interface IntegrationPort {
  permissions(projectId: string): Promise<{ browse: boolean; create: boolean; administer: boolean }>;
  issueTypes(projectId: string, startAt: number): Promise<Page<IssueType>>;
  fields(projectId: string, typeId: string, startAt: number): Promise<Page<Field>>;
  confluencePage(pageId: string): Promise<{ status: string; version: number }>;
}
export type IntegrationResult = { contextVerified: boolean; browse: boolean; create: boolean; administer: boolean; types: Array<{ id: string; requiredFields: string[] }>; confluence: 'NOT_REQUESTED' | 'ACCESSIBLE' | 'UNAVAILABLE'; durationsMs: Record<string, number>; handoffEnabled: false };

async function allPages<T>(fetch: (start: number) => Promise<Page<T>>): Promise<T[]> {
  const result: T[] = [];
  let start = 0;
  for (let count = 0; count < 100; count++) {
    const page = await fetch(start);
    if (!Array.isArray(page.values) || page.startAt !== start || !Number.isSafeInteger(page.total) || page.total < 0) throw new Error('INVALID_PAGINATION');
    result.push(...page.values);
    if (result.length > page.total || (page.isLast === true && result.length !== page.total)) throw new Error('INVALID_PAGINATION');
    if (result.length === page.total) return result;
    if (page.values.length === 0) throw new Error('STALLED_PAGINATION');
    start += page.values.length;
  }
  throw new Error('PAGINATION_LIMIT');
}

export async function inspectIntegration(context: TrustedContext, port: IntegrationPort, pageId?: string, now: () => number = Date.now): Promise<IntegrationResult> {
  const projectId = context.extension?.project?.id;
  if (!context.accountId || !context.cloudId || !context.installContext || !projectId || !/^\d+$/.test(projectId)) throw new Error('MISSING_TRUSTED_CONTEXT');
  if (pageId !== undefined && !/^\d+$/.test(pageId)) throw new Error('INVALID_PAGE_ID');
  const durationsMs: Record<string, number> = {};
  async function timed<T>(label: string, fn: () => Promise<T>): Promise<T> { const start = now(); try { return await fn(); } finally { durationsMs[label] = Math.max(0, now() - start); } }
  const permission = await timed('jiraPermissions', () => port.permissions(projectId));
  const types: IntegrationResult['types'] = [];
  if (permission.browse && permission.create) {
    const items = await allPages(start => timed(`jiraIssueTypes:${start}`, () => port.issueTypes(projectId, start)));
    for (const type of items.filter(item => !item.subtask)) {
      if (!/^\d+$/.test(type.id)) throw new Error('INVALID_ISSUE_TYPE');
      const fields = await allPages(start => timed(`jiraFields:${type.id}:${start}`, () => port.fields(projectId, type.id, start)));
      types.push({ id: type.id, requiredFields: fields.filter(field => field.required).map(field => field.fieldId) });
    }
  }
  let confluence: IntegrationResult['confluence'] = 'NOT_REQUESTED';
  if (pageId && permission.browse) {
    try { const page = await timed('confluenceRead', () => port.confluencePage(pageId)); confluence = page.status === 'current' && Number.isInteger(page.version) ? 'ACCESSIBLE' : 'UNAVAILABLE'; }
    catch (error) { rethrowConsentRequired(error); confluence = 'UNAVAILABLE'; }
  }
  return { contextVerified: true, ...permission, types, confluence, durationsMs, handoffEnabled: false };
}
