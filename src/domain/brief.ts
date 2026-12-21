import type { Batch, PageReview, Product } from '../shared/contracts.ts';
import { validateProduct, validateQuestion } from '../shared/gd03-input.ts';
import { captured, decide, matchedTerms, type DecisionInput, type Evidence } from './decision.ts';

type Run = { product: Product; batch: Batch; searchTool?: string };
type BriefInput = DecisionInput & Run & { summary?: string; template?: 'FAQ' | 'VERBATIM' };

const unsafeLine = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}<>]|https?:\/\/|\S+@\S+|(?:password|token|secret)\s*[:=]/iu;

/** Local preview only. The caller supplies freshly computed inputs, never a client decision. */
export function buildBrief(input: BriefInput) {
  const { batch, evidence, counts, validIds, missIds, review } = input;
  const checked = validateProduct(input.product);
  if (!checked.ok || decide(input).decision !== 'READY' || !evidence.statement ||
      review.sourceVersion !== evidence.version || review.factHash !== evidence.factHash ||
      !validateQuestion(batch.question, input.product).ok ||
      batch.market !== input.product.market || batch.locale !== input.product.locale ||
      !['SIMULATED', 'USER_SUPPLIED'].includes(batch.kind) ||
      !validIds.every(id => batch.answers.some(a => a.attemptId === id && a.status === 'completed' && a.text.trim()))) {
    throw new Error('Refresh the check and complete review before previewing a brief.');
  }
  const { model, topic, publicUrl, market } = checked.value.product;
  const demo = batch.kind === 'SIMULATED';
  const prefix = demo ? '[DEMO] ' : '';
  const title = (input.summary ?? `Clarify ${topic} on the ${model.name} page`).trim();
  const summary = prefix + (demo ? title.replace(/^\[DEMO\]\s*/i, '') : title);
  if (summary.length <= prefix.length || summary.length > 255 || unsafeLine.test(summary) ||
      batch.answers.some(a => a.text.trim() && a.text.trim() === summary.slice(prefix.length)) ||
      (!demo && /^\[DEMO\]/i.test(summary))) {
    throw new Error('Use a short, single-line summary without links, markup or private data.');
  }
  if ([batch.question, topic, model.name, evidence.statement, evidence.version!].some(value => unsafeLine.test(value))) {
    throw new Error('Check the wording for sensitive data or markup before sharing.');
  }
  const template = input.template ?? 'FAQ';
  if (template !== 'FAQ' && template !== 'VERBATIM') throw new Error('Choose a supported wording template.');
  const fields: Record<string, string> = {
    'Reader question': batch.question,
    Observation: `${model.name} appeared in ${counts.model} of ${validIds.length} ${demo ? 'simulated' : 'user-supplied'} answers. ${missIds.length} mentioned a tracked alternative without the model.`,
    'Verified fact': evidence.statement,
    Source: `${demo ? 'Demo product facts' : 'Approved product facts'} · ${market} · version ${evidence.version}`,
    'Requested edit': `Explain ${topic} ${demo && input.product.productKey === 'RX42' ? 'beside the size selector' : 'in the product details'} on ${publicUrl}.`,
    [template === 'FAQ' ? 'Suggested FAQ' : 'Suggested wording']: template === 'FAQ'
      ? `What should buyers know about ${topic}? ${evidence.statement}` : evidence.statement,
    'Review criteria': 'Verify the market and current product facts. Match the brand voice. Avoid promises about stock, medical benefits, AI placement or sales. Add the published URL and review date.',
  };
  return { summary, fields };
}

function context({ product, batch, searchTool }: Run) {
  const entity = (item: Product['model']) => [item.name, ...[...item.aliases].sort()];
  return JSON.stringify([
    product.productKey, product.market, product.locale, product.topic, product.publicUrl, entity(product.brand), entity(product.model),
    product.rivals.map(r => [r.type, ...entity(r)]), batch.question, batch.market, batch.locale,
    batch.channel, batch.modelVersion, searchTool,
  ]);
}

export function compareRuns(a: Run, b: Run) {
  if (a.batch.kind !== b.batch.kind) return 'Separate samples';
  const unknown = (v?: string) => !v?.trim() || v.trim().toLowerCase() === 'unknown';
  if (unknown(a.batch.modelVersion) || unknown(a.batch.channel) || unknown(a.searchTool) || context(a) !== context(b)) {
    return 'Different conditions';
  }
  return 'Comparable';
}

/** Scope, same URL, linked task and current permission must be checked by the caller. */
export function reviewUpdate(previous: PageReview, current: PageReview, evidence: Evidence) {
  if (evidence.status === 'CONFLICT') return { status: 'Conflicting evidence', reason: 'Resolve conflicting approvals.' };
  if (evidence.status !== 'VERIFIED' || !evidence.version || !evidence.statement?.trim()) {
    return { status: 'Verify the fact', reason: 'Refresh access and the current public approval.' };
  }
  if (!captured(previous) || !captured(current) || Date.parse(current.capturedAt) <= Date.parse(previous.capturedAt)) {
    return { status: 'Review needed', reason: 'Enter a newer excerpt and its capture time.' };
  }
  if (current.status === 'PRESENT') return { status: 'Page updated', reason: 'The reviewed text covers the fact. Jira status is unchanged.' };
  if (current.status === 'CONFLICTING') return { status: 'Conflicting evidence', reason: 'Resolve the contradiction before publishing.' };
  if (current.status === 'MISSING') {
    if (matchedTerms(current.text, evidence.terms ?? []).length && !current.overrideReason?.trim()) {
      return { status: 'Review needed', reason: 'Explain why the matched wording is insufficient.' };
    }
    return { status: 'Still missing', reason: 'Missing from reviewed text.' };
  }
  return { status: 'Review needed', reason: 'Confirm whether the edited wording covers the fact.' };
}
