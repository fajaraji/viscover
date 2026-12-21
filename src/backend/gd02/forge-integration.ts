import type { Field, IntegrationPort, IssueType, Page } from './integration.ts';

type HttpResponse = { ok: boolean; status: number; json(): Promise<unknown> };
type UserApi = { requestJira(path: unknown): Promise<HttpResponse>; requestConfluence(path: unknown): Promise<HttpResponse> };
type Route = (strings: TemplateStringsArray, ...values: (string | number)[]) => unknown;
type Obj = Record<string, unknown>;
function obj(value: unknown): Obj { if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('INVALID_RESPONSE'); return value as Obj; }
function page(value: unknown, field: 'issueTypes' | 'fields'): { body: Obj; values: unknown[] } { const body = obj(value); if (!Array.isArray(body[field]) || !Number.isSafeInteger(body.startAt) || !Number.isSafeInteger(body.total)) throw new Error('INVALID_RESPONSE'); return { body, values: body[field] as unknown[] }; }

/** Inject api.asUser() and the Forge route tag. Do not pass asApp or browser context. */
export function forgeIntegrationPort(user: UserApi, route: Route, pageSize = 50): IntegrationPort {
  if (!Number.isSafeInteger(pageSize) || pageSize < 1 || pageSize > 50) throw new Error('INVALID_PAGE_SIZE');
  async function get(response: Promise<HttpResponse>): Promise<unknown> { const result = await response; if (!result.ok) throw new Error(`ATLASSIAN_HTTP_${result.status}`); return result.json(); }
  return {
    async permissions(projectId) {
      const data = obj(await get(user.requestJira(route`/rest/api/3/mypermissions?projectId=${projectId}&permissions=${'BROWSE_PROJECTS,CREATE_ISSUES,ADMINISTER_PROJECTS'}`)));
      const permissions = obj(data.permissions);
      const has = (name: string) => obj(permissions[name]).havePermission === true;
      return { browse: has('BROWSE_PROJECTS'), create: has('CREATE_ISSUES'), administer: has('ADMINISTER_PROJECTS') };
    },
    async issueTypes(projectId, start): Promise<Page<IssueType>> {
      const { body, values } = page(await get(user.requestJira(route`/rest/api/3/issue/createmeta/${projectId}/issuetypes?startAt=${start}&maxResults=${pageSize}`)), 'issueTypes');
      return { startAt: body.startAt as number, total: body.total as number, values: values.map(value => { const item = obj(value); if (typeof item.id !== 'string' || typeof item.subtask !== 'boolean') throw new Error('INVALID_RESPONSE'); return { id: item.id, subtask: item.subtask }; }) };
    },
    async fields(projectId, typeId, start): Promise<Page<Field>> {
      const { body, values } = page(await get(user.requestJira(route`/rest/api/3/issue/createmeta/${projectId}/issuetypes/${typeId}?startAt=${start}&maxResults=${pageSize}`)), 'fields');
      return { startAt: body.startAt as number, total: body.total as number, values: values.map(value => { const item = obj(value); if (typeof item.fieldId !== 'string' || typeof item.required !== 'boolean') throw new Error('INVALID_RESPONSE'); return { fieldId: item.fieldId, required: item.required }; }) };
    },
    async confluencePage(pageId) {
      const data = obj(await get(user.requestConfluence(route`/wiki/api/v2/pages/${pageId}?body-format=${'storage'}`)));
      const version = obj(data.version).number;
      if (typeof data.status !== 'string' || typeof version !== 'number') throw new Error('INVALID_RESPONSE');
      return { status: data.status, version };
    },
  };
}
