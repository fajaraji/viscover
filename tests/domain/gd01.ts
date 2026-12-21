import { readFileSync } from 'node:fs';
import { decisionUi, type Decision } from '../../src/shared/contracts.ts';
import { invoke } from '../integration/mock-bridge.ts';

function load(name: string) {
  const path = `tests/fixtures/${name}`;
  try {
    return JSON.parse(readFileSync(new URL(`../fixtures/${name}`, import.meta.url), 'utf8'));
  } catch {
    console.error(`FIXTURE-LOAD: expected valid fixture ${path}; actual missing or invalid JSON. Restore the fixture from the approved reference.`);
    process.exit(1);
  }
}
function check(id: string, actual: unknown, expected: unknown, remedy: string) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    console.error(`${id}: expected ${JSON.stringify(expected)}; actual ${JSON.stringify(actual)}. ${remedy}`);
    process.exitCode = 1;
  }
}
const sample = load('runner-x.json');
// This small fixture oracle covers the published baseline only; it is not the production matcher.
const answers: string[] = sample.batch.answers.map((answer: { text: string }) => answer.text);
const has = (answer: string, term: string) => new RegExp(`\\b${term}\\b`, 'i').test(answer);
check('A01-counts', ['Runner X', 'Brand R', 'Runner A', 'Runner B'].map(term => answers.filter(answer => has(answer, term)).length), [1, 2, 4, 3], 'Inspect the sample and matching oracle.');
check('A01-misses', answers.filter(answer => !has(answer, 'Runner X') && (has(answer, 'Runner A') || has(answer, 'Runner B'))).length, 4, 'Inspect the miss definition.');
check('A01-target-ids', sample.batch.answers.filter((answer: { text: string }) => has(answer.text, 'Runner X')).map((answer: { attemptId: string }) => answer.attemptId), ['03'], 'Inspect the contributing answer IDs.');
check('A01-miss-ids', sample.batch.answers.filter((answer: { text: string }) => !has(answer.text, 'Runner X') && (has(answer.text, 'Runner A') || has(answer.text, 'Runner B'))).map((answer: { attemptId: string }) => answer.attemptId), ['01', '02', '04', '05'], 'Inspect the miss IDs.');
const editedAnswers = [...answers];
editedAnswers[0] = `${editedAnswers[0]} Runner X is another option.`;
check('A01-edited-target', editedAnswers.filter(answer => has(answer, 'Runner X')).length, 2, 'Recount after changing a simulated answer.');
check('A01-edited-misses', editedAnswers.filter(answer => !has(answer, 'Runner X') && (has(answer, 'Runner A') || has(answer, 'Runner B'))).length, 3, 'Recompute misses from the edited answers.');
check('A01-original-unchanged', answers.filter(answer => has(answer, 'Runner X')).length, 1, 'Keep the original fixture immutable.');
const lamp = load('desk-eight.json');
const lampAnswers: string[] = lamp.batch.answers.map((answer: { text: string }) => answer.text);
check('A08-reference-counts', ['Desk Eight', 'Lamp One', 'Desk Two'].map(term => lampAnswers.filter(answer => has(answer, term)).length), [0, 2, 2], 'Inspect the Desk Eight sample.');
check('A08-reference-misses', lampAnswers.filter(answer => !has(answer, 'Desk Eight') && (has(answer, 'Lamp One') || has(answer, 'Desk Two'))).length, 3, 'Inspect the Desk Eight miss definition.');
const cases = load('reference-cases.json');
check('reference-coverage', cases.length, 29, 'Restore the reference rows.');
check('reference-ids', cases.map((test: { id: string }) => test.id), Array.from({ length: 29 }, (_, i) => `REF-${String(i + 1).padStart(2, '0')}`), 'Restore the reference IDs and order.');
// A fixture-level oracle over explicit reviewer dispositions. It does not read live
// sources, validate imports, perform matching, or implement the application.
function referenceDecision(input: { invalid: string | null; validAnswers: number; targetMentions: number; misses: number; fact: string; relevance: string; fit: string; page: string }): Decision {
  if (input.invalid) return 'INVALID_INPUT';
  if (input.validAnswers < 3) return 'NEED_MORE';
  if (input.targetMentions * 2 >= input.validAnswers || input.misses < 2) return 'NO_SIGNAL';
  if (input.fact === 'conflicting-active') return 'CONFLICT';
  if (input.fact !== 'current' && input.fact !== 'valid-through-today') return 'VERIFY_FACT';
  if (input.page === 'conflicting') return 'CONFLICT';
  if (input.fit === 'no') return 'NOT_FIT';
  if (input.relevance !== 'two-distinct-confirmed' || input.fit !== 'yes' || input.page === 'unanswered' || input.page === 'missing-without-override-reason') return 'REVIEW';
  if (input.page === 'equivalent') return 'COVERED';
  if (input.page === 'missing') return 'READY';
  throw new Error(`Unsupported fixture page state: ${input.page}`);
}
for (const test of cases) {
  if (test.status === 'blocked-interpretation') continue;
  const { validAnswers, targetMentions, misses } = test.input;
  check(`${test.id}-counts-valid`, Number.isInteger(validAnswers) && Number.isInteger(targetMentions) && Number.isInteger(misses) && validAnswers >= 0 && targetMentions >= 0 && misses >= 0 && targetMentions + misses <= validAnswers, true, 'Use possible counts: target mentions and misses are disjoint subsets of valid answers.');
  let actual: string;
  try { actual = referenceDecision(test.input); } catch { actual = 'UNSUPPORTED_FIXTURE'; }
  check(test.id, actual, test.expected, 'Inspect the fixture input and approved decision order.');
}
const exactHalf = cases.find((test: { id: string }) => test.id === 'REF-12').input;
check('REF-12-exact-half', exactHalf.targetMentions * 2, exactHalf.validAnswers, 'Use a target count exactly equal to half of valid answers.');
check('reference-blocked', cases.filter((test: { status: string }) => test.status === 'blocked-interpretation').map((test: { id: string }) => test.id), [], 'Restore the approved reference cases.');
const scenarios = load('reference-scenario-inputs.json');
check('scenario-ids', scenarios.map((test: { id: string }) => test.id), cases.filter((test: { status: string }) => test.status !== 'blocked-interpretation').map((test: { id: string }) => test.id), 'Restore all unblocked source-level scenario inputs.');
for (const scenario of scenarios) {
  const reference = cases.find((test: { id: string }) => test.id === scenario.id);
  check(`${scenario.id}-expected`, scenario.expected, reference.expected, 'Keep the scenario expectation aligned with the reference table.');
  check(`${scenario.id}-base`, ['runner-x.json', 'desk-eight.json'].includes(scenario.base), true, 'Use an approved simulated baseline.');
}
// These checks exercise the two clarified examples against a small offline
// oracle. They are not substitutes for app-level matching or validation.
const repeatedScenario = scenarios.find((test: { id: string }) => test.id === 'REF-04');
const repeatedText = repeatedScenario.overrides['batch.answers[1].text'] as string;
const repeatedAnswers = [...answers];
repeatedAnswers[1] = repeatedText;
check('REF-04-occurrences', (repeatedText.match(/\bRunner A\b/gi) ?? []).length, 3, 'Preserve the repeated mention in one answer.');
check('REF-04-contributing-answers', repeatedAnswers.filter(answer => has(answer, 'Runner A')).length, 4, 'Count an entity at most once in each answer.');
const repeatedInput = { ...cases.find((test: { id: string }) => test.id === 'REF-04').input,
  validAnswers: repeatedAnswers.length,
  targetMentions: repeatedAnswers.filter(answer => has(answer, 'Runner X')).length,
  misses: repeatedAnswers.filter(answer => !has(answer, 'Runner X') && (has(answer, 'Runner A') || has(answer, 'Runner B'))).length };
check('REF-04-outcome', referenceDecision(repeatedInput), repeatedScenario.expected, 'Recheck the baseline review and counts.');

const collisionScenario = scenarios.find((test: { id: string }) => test.id === 'REF-09');
const modelAliases = collisionScenario.overrides['product.model.aliases'] as string[];
const rivalAliases = collisionScenario.overrides['product.rivals[0].aliases'] as string[];
const normalizeAlias = (value: string) => value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const collides = (first: string[], second: string[]) => first.some(alias => second.some(other => normalizeAlias(alias) === normalizeAlias(other)));
const collision = collides(modelAliases, rivalAliases);
check('REF-09-collision', collision, true, 'Use an alias shared across different entities after normalization.');
const collisionInput = { ...cases.find((test: { id: string }) => test.id === 'REF-09').input, invalid: collision ? 'cross-entity alias collision' : null };
check('REF-09-outcome', referenceDecision(collisionInput), collisionScenario.expected, 'Reject the cross-entity collision.');

const guards = load('clarification-guards.json');
for (const guard of guards) {
  if (guard.attemptIds) {
    const duplicate = new Set(guard.attemptIds).size !== guard.attemptIds.length || new Set(guard.sourceObservationIds).size !== guard.sourceObservationIds.length;
    check(guard.id, duplicate ? 'INVALID_INPUT' : 'NO_DUPLICATE', guard.expected, 'Reject repeated attempt and source observation IDs.');
  } else {
    check(`${guard.id}-distinct`, collides(guard.modelAliases, guard.competitorAliases), false, 'Do not mistake a short or generic alias alone for a collision.');
    check(`${guard.id}-expected`, guard.expected, 'WARN_REVIEW', 'Preserve the reference warning expectation.');
  }
}
const readyInput = cases.find((test: { id: string }) => test.id === 'REF-01').input;
const precedenceCases = [
  { id: 'ORDER-01', input: { ...readyInput, invalid: 'leading question', validAnswers: 1, fact: 'missing' }, expected: 'INVALID_INPUT' },
  { id: 'ORDER-02', input: { ...readyInput, validAnswers: 2, fact: 'missing' }, expected: 'NEED_MORE' },
  { id: 'ORDER-03', input: { ...readyInput, misses: 1, fact: 'conflicting-active' }, expected: 'NO_SIGNAL' },
  { id: 'ORDER-04', input: { ...readyInput, fact: 'conflicting-active', fit: 'no', page: 'conflicting' }, expected: 'CONFLICT' },
  { id: 'ORDER-05', input: { ...readyInput, fact: 'missing', fit: 'no', page: 'conflicting' }, expected: 'VERIFY_FACT' },
  { id: 'ORDER-06', input: { ...readyInput, fit: 'no', relevance: 'insufficient', page: 'unanswered' }, expected: 'NOT_FIT' },
  { id: 'ORDER-07', input: { ...readyInput, relevance: 'insufficient', page: 'equivalent' }, expected: 'REVIEW' },
];
for (const test of precedenceCases) check(test.id, referenceDecision(test.input), test.expected, 'Inspect precedence in the offline reference oracle.');
const clarifications = load('clarification-cases.json');
check('clarification-coverage', clarifications.map((test: { id: string }) => test.id), Array.from({ length: 8 }, (_, i) => `CE-${i + 1}`), 'Restore CE-1–8 in order.');
for (const test of clarifications) check(`${test.id}-input`, Boolean(test.fixtureInput), true, 'Restore the structured fixture input.');
const parserCases = load('confluence-cases.json');
for (const test of parserCases) {
  if (!test.fixture) continue;
  let available = true;
  try { readFileSync(new URL(`../fixtures/${test.fixture}`, import.meta.url), 'utf8'); } catch { available = false; }
  check(test.id, available, true, 'Restore the local parser input.');
}
const facts = load('fact-validation-cases.json');
check('fact-fixture-ids', facts.map((test: { id: string }) => test.id), Array.from({ length: 7 }, (_, i) => `FACT-${String(i + 1).padStart(2, '0')}`), 'Restore the fact-validation fixture cases.');
check('decision-labels', Object.keys(decisionUi).length, 9, 'Restore all decision labels.');
check('decision-label-content', Object.values(decisionUi).every(value => value.label.trim() && value.action.trim()), true, 'Provide a readable label and action for every outcome.');
const mockCapabilities = invoke('getCapabilities', {});
check('mock-capabilities', mockCapabilities.ok && mockCapabilities.data, { canRead: false, canCreate: false, canReconcile: false, confluenceAvailable: false, handoffEnabled: false, guidance: ['Offline mock; no integration is connected.'] }, 'Keep mock capabilities distinct from real access.');
check('bridge-write', invoke('deleteRun', { runId: 'mock', expectedRevision: 1 }).ok, false, 'Keep mock writes disabled.');
check('bridge-create', invoke('createIssue', { runId: 'mock', reviewHash: 'mock', typeId: 'mock', summary: 'mock', templateId: 'mock', previewHash: 'mock', consent: true }).ok, false, 'Keep mock writes disabled.');
check('bridge-manual', invoke('reserveManualHandoff', { runId: 'mock', reviewHash: 'mock', typeId: 'mock', summary: 'mock', templateId: 'mock', previewHash: 'mock', consent: true }).ok, false, 'Keep mock writes disabled.');
const mockEvidence = invoke('getEvidence', { runId: 'mock' });
check('mock-evidence', mockEvidence.ok, false, 'Do not expose evidence through an unimplemented mock.');
check('mock-retry', !mockEvidence.ok && mockEvidence.error.retryLimit, 0, 'Keep unimplemented mock operations non-retryable.');
check('runner-provenance', sample.batch.kind, 'SIMULATED', 'Label the fixture as simulated.');
check('desk-provenance', lamp.batch.kind, 'SIMULATED', 'Label the fixture as simulated.');
if (!process.exitCode) console.log('GD-01 checks passed: sample counts, 29 reference dispositions, clarified fixture cases and guards. App decisions, parser and integrations not executed.');
