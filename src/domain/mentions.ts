import type { Batch, Product } from '../shared/contracts.ts';
import { duplicateAttempts, parseImport, validateProduct, validateQuestion } from '../shared/gd03-input.ts';

type Hit = { attemptId: string; entity: string; text: string; start: number; end: number };
type Token = { value: string; start: number; end: number };
export type MentionAnalysis = {
  counts: Record<string, number>;
  validIds: string[];
  missIds: string[];
  skipped: { attemptId: string; reason: string }[];
  hits: Hit[];
  warnings: string[];
};

const normalize = (text: string) => text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const webAddress = /(?:https?:\/\/|www\.)[^\s<>"\]]+|(?<![\p{L}\p{N}-])(?:[\p{L}\p{N}-]+\.)+[\p{L}]{2,}(?::\d+)?(?:[/?#][^\s<>"\]]*)?/giu;

// Keep UTF-16 positions stable for highlighting. A masked region breaks a phrase
// so that "Runner https://example.org X" cannot produce a synthetic match.
function visibleText(text: string): string {
  const mask = (part: string) => '\0'.repeat(part.length);
  const chars = text.replace(/^[ \t]{0,3}\[[^\]\n]+\]:[^\n]*/gm, mask).split('');
  for (let i = 1; i < chars.length; i++) {
    if (chars[i - 1] !== ']' || (chars[i] !== '(' && chars[i] !== '[')) continue;
    const open = chars[i], close = open === '(' ? ')' : ']';
    let depth = 1, end = i + 1;
    for (; end < chars.length && depth; end++) {
      if (chars[end] === '\\') end++;
      else if (chars[end] === open) depth++;
      else if (chars[end] === close) depth--;
    }
    if (depth === 0) {
      chars.fill('\0', i, end);
      i = end - 1;
    }
  }
  return chars.join('').replace(webAddress, mask);
}

// Compatibility characters can expand to multiple letters or even words.
// Record the original boundaries before matching the normalized token sequence.
function tokenize(text: string): Token[] {
  const pieces: string[] = [], starts: number[] = [], ends: number[] = [];
  for (const match of visibleText(text).matchAll(/\P{M}\p{M}*|\p{M}+/gu)) {
    const part = match[0].normalize('NFKC').toLowerCase();
    pieces.push(part);
    for (let j = 0; j < part.length; j++) {
      starts.push(match.index);
      ends.push(match.index + match[0].length);
    }
  }
  return Array.from(pieces.join('').matchAll(/[\p{L}\p{N}]+|\0+/gu), match => ({
    value: match[0], start: starts[match.index], end: ends[match.index + match[0].length - 1],
  }));
}

function checkRepeats(batch: Batch, confirmations: string[]): boolean {
  const required = duplicateAttempts(batch.answers);
  const repeated = new Set(required);
  const groups = new Set(batch.answers.filter(a => repeated.has(a.attemptId)).map(a => normalize(a.text)));
  const allowed = new Set(batch.answers.filter(a => groups.has(normalize(a.text))).map(a => a.attemptId));
  const confirmed = new Set(confirmations);
  // The card UI confirms each repeat. REF-06 also includes its first observation.
  if (confirmed.size !== confirmations.length || required.some(id => !confirmed.has(id)) ||
      confirmations.some(id => !allowed.has(id))) {
    throw new Error('Confirm each repeated answer as a distinct observation.');
  }
  return required.length > 0;
}

export function countMentions(product: Product, batch: Batch, independentRepeatIds: string[] = []): MentionAnalysis {
  const profile = validateProduct(product);
  if (!profile.ok) throw new Error(profile.error);
  const question = validateQuestion(batch.question, product);
  if (!question.ok) throw new Error(question.error);
  // Stored partial observations may be empty (REF-11). Keep the import boundary strict.
  const answers = batch.answers.map(a => a.status === 'completed' && typeof a.text === 'string' && !a.text.trim()
    ? { ...a, status: 'failed' } : a);
  const parsed = parseImport(JSON.stringify({ ...batch, answers }), question.value, product.market, product.locale);
  if (!parsed.ok) throw new Error(parsed.error);
  const warnings = new Set(profile.value.warnings);
  if (checkRepeats(batch, independentRepeatIds)) warnings.add('Repeated text was confirmed as independent. Check the original observations.');

  const counts: Record<string, number> = {};
  const phrases = [product.model, product.brand, ...product.rivals].map((item, i) => {
    const entity = i === 0 ? 'model' : i === 1 ? 'brand' : 'rival' + (i - 2);
    counts[entity] = 0;
    for (const alias of item.aliases) {
      if (['wide', 'running', 'desk', 'size'].includes(normalize(alias))) {
        warnings.add('“' + alias + '” is generic. Review its matched context.');
      }
    }
    const variants = new Set([item.name, ...item.aliases].map(normalize));
    return { entity, aliases: [...variants].map(s => s.split(' ')).sort((a, b) => b.length - a.length) };
  });
  const result: MentionAnalysis = { counts, validIds: [], missIds: [], skipped: [], hits: [], warnings: [...warnings] };
  for (const { attemptId, status, text } of batch.answers) {
    if (status !== 'completed' || !text.trim()) {
      result.skipped.push({ attemptId, reason: status === 'completed' ? 'empty' : status });
      continue;
    }
    result.validIds.push(attemptId);
    const tokens = tokenize(text);
    const seen = new Set<string>();
    for (const [i, token] of tokens.entries()) {
      for (const { entity, aliases } of phrases) {
        const match = aliases.find(words => words.every((word, j) => tokens[i + j]?.value === word));
        if (!match) continue;
        const end = tokens[i + match.length - 1].end;
        result.hits.push({ attemptId, entity, text: text.slice(token.start, end), start: token.start, end });
        seen.add(entity);
      }
    }
    for (const entity of seen) counts[entity]++;
    if (!seen.has('model') && [...seen].some(key => key.startsWith('rival'))) result.missIds.push(attemptId);
  }
  return result;
}

type Snapshot = { runId: string; product: Product; batch: Batch; expiresAt: string; independentRepeatIds?: string[] };

function stableFields(p: Product) {
  return JSON.stringify([p.productKey, p.market, p.locale, p.pageId, p.topic, p.publicUrl,
    p.model.name, p.brand.name, p.rivals.map(r => [r.name, r.type])]);
}

function freeze<T>(value: T): T {
  if (value && typeof value === 'object') {
    Object.freeze(value);
    for (const item of Object.values(value)) freeze(item);
  }
  return value;
}

/** The caller owns authorization and allocation of a new run ID. */
export function deriveAliasAnalysis(parent: Snapshot, product: Product, now = Date.now()) {
  if (!parent.runId || !Number.isFinite(now) || !(Date.parse(parent.expiresAt) > now)) throw new Error('Run unavailable.');
  if (stableFields(parent.product) !== stableFields(product)) throw new Error('Only aliases may change. Start a new check.');
  const independentRepeatIds = parent.independentRepeatIds ?? [];
  const analysis = countMentions(product, parent.batch, independentRepeatIds);
  return freeze(structuredClone({
    parentId: parent.runId, product, batch: parent.batch, expiresAt: parent.expiresAt, independentRepeatIds, review: null, analysis,
  }));
}
