import type { Answer, Batch, Product, StartRunInput } from './contracts.ts';

export type InputResult<T> = { ok: true; value: T } | { ok: false; error: string };
const fail = (error: string): InputResult<never> => ({ ok: false, error });
const record = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const exact = (v: Record<string, unknown>, allowed: string[]) => Object.keys(v).every(key => allowed.includes(key));
const text = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0;
const tokens = (v: string) => v.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const isHttpsLink = (value: unknown): boolean => {
  if (typeof value !== 'string') return false;
  try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password && !/^https:\/\/[^/?#]*@/i.test(value); }
  catch { return false; }
};

export function validateProduct(product: Product): InputResult<{ product: Product; warnings: string[] }> {
  const entities = [product.brand, product.model, ...product.rivals];
  if (product.rivals.length < 1 || product.rivals.length > 5 || product.rivals.some(r => !['BRAND', 'MODEL'].includes(r.type))) return fail('Add one to five competitors and select each type.');
  if (!text(product.productKey) || !text(product.topic) || !/^[A-Z]{2}$/.test(product.market) || !['en', 'id'].includes(product.locale)) return fail('Enter a product key, topic, two-letter market and supported language.');
  if (product.pageId && !/^\d+$/.test(product.pageId)) return fail('Enter a numeric Confluence page ID.');
  const url = normalizePublicUrl(product.publicUrl); if (!url.ok) return url;
  const owners = new Map<string, number>(); const warnings: string[] = [];
  for (const [index, entity] of entities.entries()) {
    if (!text(entity.name) || entity.name.length > 80 || entity.aliases.length > 5 || entity.aliases.some(alias => !text(alias) || alias.length > 80)) return fail('Give each entity a name and up to five nonempty aliases of at most 80 characters.');
    for (const name of [entity.name, ...entity.aliases]) {
      const key = tokens(name);
      if (!key) return fail('Entity names and aliases must contain letters or numbers.');
      if (owners.has(key) && owners.get(key) !== index) return fail('Two entities share the same name or alias. Change the duplicate.');
      owners.set(key, index);
      if (key.length <= 3 || ['shoe', 'shoes', 'lamp', 'light', 'brand', 'model'].includes(key)) warnings.push(`“${name}” is short or generic. Review its matched context.`);
    }
  }
  return { ok: true, value: { product: { ...product, publicUrl: url.value }, warnings: [...new Set(warnings)] } };
}

export function duplicateAttempts(answers: Answer[]): string[] {
  const seen = new Set<string>(); const repeats: string[] = [];
  for (const answer of answers) {
    const value = tokens(answer.text);
    if (value && seen.has(value)) repeats.push(answer.attemptId);
    if (value) seen.add(value);
  }
  return repeats;
}

export function normalizePublicUrl(value: string): InputResult<string> {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || /^https:\/\/[^/?#]*@/i.test(value) || value.split('#', 1)[0].includes('?')) return fail('Use an HTTPS URL without credentials or a query. Use a stable path for query-only variants.');
    url.hash = '';
    return { ok: true, value: url.toString() };
  } catch { return fail('Enter a valid HTTPS page URL.'); }
}

export function validateQuestion(question: string, product: Product): InputResult<string> {
  const q = question.trim();
  if (q.length < 10 || q.length > 300) return fail('Enter a neutral question of 10–300 characters.');
  const normalized = ` ${tokens(q)} `;
  for (const entity of [product.brand, product.model, ...product.rivals]) {
    for (const name of [entity.name, ...entity.aliases]) {
      const alias = tokens(name);
      if (alias && normalized.includes(` ${alias} `)) return fail('Remove product and competitor names. For example: Which option suits my needs?');
    }
  }
  return { ok: true, value: q };
}

/** Validates the batch boundary only. Server authorization and runtime validation remain mandatory. */
export function parseImport(input: string, question: string, market: string, locale: string): InputResult<Batch> {
  if (new TextEncoder().encode(input).length > 512 * 1024) return fail('The file is over 512 KB. Split the batch and try again.');
  let raw: unknown;
  try { raw = JSON.parse(input); } catch { return fail('Invalid JSON. Check the batch template and try again.'); }
  if (!record(raw) || !exact(raw, ['schemaVersion', 'kind', 'channel', 'modelVersion', 'question', 'market', 'locale', 'answers'])) return fail('Import only a batch object; remove product, source, review and other extra fields.');
  if (raw.schemaVersion !== 1 || typeof raw.kind !== 'string' || !['SIMULATED', 'USER_SUPPLIED'].includes(raw.kind) || !text(raw.channel) || !text(raw.modelVersion) || !text(raw.question) || !text(raw.market) || !text(raw.locale)) return fail('Fill in schemaVersion, kind, channel, model version, question, market and language using the template.');
  if (raw.question !== question || raw.market !== market || raw.locale !== locale) return fail('Batch question, market and language must match the current check. Import a fresh batch.');
  if (!Array.isArray(raw.answers) || raw.answers.length < 1 || raw.answers.length > 10) return fail('Include between 1 and 10 answers.');
  const ids = new Set<string>(); const observations = new Set<string>();
  for (let i = 0; i < raw.answers.length; i++) {
    const a: unknown = raw.answers[i];
    if (!record(a) || !exact(a, ['attemptId', 'sourceObservationId', 'status', 'capturedAt', 'text', 'citations']) || !text(a.attemptId) || typeof a.status !== 'string' || !['completed', 'failed', 'refused', 'truncated'].includes(a.status) || !text(a.capturedAt) || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?Z$/.test(a.capturedAt) || !Number.isFinite(Date.parse(a.capturedAt)) || new Date(a.capturedAt).toISOString().slice(0, 19) !== a.capturedAt.slice(0, 19) || typeof a.text !== 'string' || (a.status === 'completed' && !text(a.text)) || a.text.length > 12000 || !Array.isArray(a.citations) || !a.citations.every(isHttpsLink) || (a.sourceObservationId !== undefined && !text(a.sourceObservationId))) return fail(`Answer ${i + 1} is invalid. Check its ID, status, UTC capture time, text and HTTPS citations.`);
    if (ids.has(a.attemptId) || (typeof a.sourceObservationId === 'string' && observations.has(a.sourceObservationId))) return fail(`Answer ${i + 1} repeats an observation ID. Give each observation its own ID.`);
    ids.add(a.attemptId); if (typeof a.sourceObservationId === 'string') observations.add(a.sourceObservationId);
  }
  return { ok: true, value: raw as Batch };
}

/** Prepares a request only; trusted resolvers must independently validate and authorize it. */
export function prepareImportedRun(input: {
  productId: string; revision: number; product: Product; question: string; batch: Batch;
  independentRepeatIds: string[]; clientRequestId: string; inputMethod: 'JSON' | 'CARDS';
  sameQuestionConfirmed?: boolean; rightsConfirmed?: boolean;
}): InputResult<Extract<StartRunInput, { source: 'IMPORT' }>> {
  if (!text(input.productId) || !Number.isSafeInteger(input.revision) || input.revision < 1 || !text(input.clientRequestId)) return fail('Save the product before starting a check.');
  const product = validateProduct(input.product); if (!product.ok) return product;
  const question = validateQuestion(input.question, product.value.product); if (!question.ok) return question;
  const parsed = parseImport(JSON.stringify(input.batch), question.value, product.value.product.market, product.value.product.locale); if (!parsed.ok) return parsed;
  const repeats = duplicateAttempts(parsed.value.answers);
  const confirmed = new Set(input.independentRepeatIds);
  if (confirmed.size !== input.independentRepeatIds.length || repeats.length !== confirmed.size || repeats.some(id => !confirmed.has(id))) return fail('Confirm each repeated answer as a distinct observation.');
  const shared = { productId: input.productId, revision: input.revision, question: question.value, clientRequestId: input.clientRequestId, source: 'IMPORT' as const, batch: parsed.value, independentRepeatIds: [...repeats] };
  if (input.inputMethod === 'CARDS') {
    if (input.sameQuestionConfirmed !== true || input.rightsConfirmed !== true) return fail('Confirm the shared question and your right to use the answers.');
    return { ok: true, value: { ...shared, inputMethod: 'CARDS', sameQuestionConfirmed: true, rightsConfirmed: true } };
  }
  return { ok: true, value: { ...shared, inputMethod: 'JSON' } };
}
