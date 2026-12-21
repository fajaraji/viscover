import type { Decision, PageReview, Review } from '../shared/contracts.ts';

/** Construct from the current authorized source, never from imported reviews. */
export type Evidence = {
  status: 'VERIFIED' | 'VERIFY_FACT' | 'CONFLICT' | 'DENIED';
  statement?: string;
  terms?: string[];
  version?: string;
  reason?: string;
  factHash?: string;
};

export type DecisionInput = {
  counts: Record<string, number>;
  validIds: string[];
  missIds: string[];
  review: Review;
  evidence: Evidence;
  invalid?: boolean;
  /** Supply the saved IDs when evaluating edits to a confirmed requirement list. */
  requirementIds?: string[];
};

export function emptyReview(): Review {
  return { schemaVersion: 1, relevance: { status: 'UNANSWERED' }, requirements: [], page: { status: 'UNANSWERED' } };
}

function words(text: string) {
  return text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

export function matchedTerms(text: string, terms: string[]) {
  const normalized = ` ${words(text)} `;
  return terms.filter(term => words(term) && normalized.includes(` ${words(term)} `));
}

const nonempty = (s: unknown): s is string => typeof s === 'string' && !!s.trim();
function distinct(ids: string[]) {
  return Array.isArray(ids) && ids.every(nonempty) && new Set(ids).size === ids.length;
}

export function captured(page: PageReview): page is Exclude<PageReview, { status: 'UNANSWERED' }> {
  if (page.status === 'UNANSWERED' || !nonempty(page.text) || page.text.length > 20_000 ||
      !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?Z$/.test(page.capturedAt)) return false;
  const date = new Date(page.capturedAt);
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0,19) === page.capturedAt.slice(0,19);
}

function result(decision: Decision, reason: string) {
  return { decision, reason };
}

/** Pure §08 precedence over validated counts, current source and human selections. */
export function decide(input: DecisionInput) {
  const { counts, validIds, missIds, evidence, review, requirementIds } = input;
  if (evidence.status === 'DENIED') return result('VERIFY_FACT', 'Source access lost. Request access and refresh.');
  const n = validIds.length;
  const selected = review.relevance.status === 'SELECTED' ? review.relevance.attemptIds : [];
  const ids = review.requirements.map(r => r.id);
  if (input.invalid || review.schemaVersion !== 1 || n > 10 || !distinct(validIds) ||
      !distinct(missIds) || !missIds.every(id => validIds.includes(id)) ||
      !Number.isInteger(counts.model) || counts.model < 0 || counts.model + missIds.length > n ||
      !distinct(selected) || !selected.every(id => missIds.includes(id)) || !distinct(ids) ||
      (requirementIds && (!distinct(requirementIds) || ids.some(id => !requirementIds.includes(id))))) {
    return result('INVALID_INPUT', 'Check the batch, selected misses and requirement IDs.');
  }
  if (n < 3) return result('NEED_MORE', 'Collect at least three valid answers under the same conditions.');
  if (counts.model * 2 >= n) return result('NO_SIGNAL', 'The model appears in at least half of valid answers.');
  if (missIds.length < 2) return result('NO_SIGNAL', `Tracked misses: ${missIds.length} of ${n}. Review the competitor list.`);
  if (evidence.status === 'CONFLICT') return result('CONFLICT', 'Matching active approvals disagree. Ask the owner to resolve them.');
  if (evidence.status !== 'VERIFIED' || !nonempty(evidence.statement) || !nonempty(evidence.version)) {
    return result('VERIFY_FACT', evidence.reason || 'Refresh the source and check the current public approval.');
  }
  if ((review.sourceVersion !== undefined && review.sourceVersion !== evidence.version) ||
      (review.factHash !== undefined && review.factHash !== evidence.factHash)) {
    return result('VERIFY_FACT', 'The approved evidence changed. Refresh and review again.');
  }
  if (!review.sourceVersion || review.factHash !== evidence.factHash) {
    return result('REVIEW', 'Start a review of the current approved evidence.');
  }
  const { page, requirements } = review;
  if (captured(page) && page.status === 'CONFLICTING') return result('CONFLICT', 'The reviewed text contradicts the approved statement.');
  const failed = requirements.find(r => r.fit === 'NO' && nonempty(r.description) && nonempty(r.reason));
  if (failed) return result('NOT_FIT', `Unmet requirement: ${failed.description}`);
  if (selected.length < 2) return result('REVIEW', 'Confirm two distinct misses that positively recommend relevant alternatives.');
  if (!ids.length || (requirementIds && ids.length !== requirementIds.length) ||
      requirements.some(r => r.fit !== 'YES' || !nonempty(r.reason) || !nonempty(r.description))) {
    return result('REVIEW', 'Confirm each buyer requirement and explain why it fits.');
  }
  if (!captured(page)) return result('REVIEW', 'Enter the reviewed text (up to 20,000 characters), capture time and coverage.');
  if (page.status === 'PRESENT') return result('COVERED', 'The reviewed text already expresses the approved meaning.');
  if (page.status !== 'MISSING') return result('REVIEW', 'Confirm whether the reviewed text covers the fact.');
  if (matchedTerms(page.text, evidence.terms ?? []).length && !nonempty(page.overrideReason)) {
    return result('REVIEW', 'Explain why the matching wording does not communicate the approved fact.');
  }
  return result('READY', 'Missing from reviewed text. Review the proposed wording and audience.');
}
