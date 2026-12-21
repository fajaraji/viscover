import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { countMentions } from '../../src/domain/mentions.ts';
import { checkPage, type FactRow } from '../../src/domain/facts.ts';
import { decide, emptyReview, matchedTerms, type Evidence } from '../../src/domain/decision.ts';
import { buildBrief, compareRuns, reviewUpdate } from '../../src/domain/brief.ts';
import type { Batch, Decision, PageReview, Product, Requirement, Review } from '../../src/shared/contracts.ts';

type Scenario = {
  id: string; base: string; expected: Decision; overrides: Record<string, unknown>;
  controls?: {independentRepeatIds: string[]};
};
type Fixture = {
  product: Product; batch: Batch; asOf: string;
  source: { pageVersion: number; facts: FactRow[] };
  snapshot: { text: string; capturedAt: string };
  review: {
    pageVersion: number; fit: Requirement['fit']; fitReason: string;
    relevanceStatus?: 'INSUFFICIENT'; relevantIds: string[];
    coverage: PageReview['status']; coverageReason: string;
  };
};
const load = (name: string) => JSON.parse(readFileSync(new URL('../fixtures/' + name, import.meta.url), 'utf8'));
const scenarios: Scenario[] = load('reference-scenario-inputs.json');

// Test-only interpreter of checked-in §26 fixture edits. No upload or UI accepts these paths.
function fixture(scenario: Scenario) {
  const data = load(scenario.base);
  for (const [path, value] of Object.entries(scenario.overrides)) {
    const keys = path.replace(/\[(\d+)\]/g, '.$1').split('.');
    const last = keys.pop()!;
    let parent = data;
    for (const key of keys) {
      assert(Object.hasOwn(parent, key));
      parent = parent[key];
    }
    assert(/^[a-zA-Z0-9]+$/.test(last));
    parent[last] = value;
  }
  return data as Fixture;
}

function approved(f: Fixture): Evidence {
  const columns = ['productKey','market','topic','status','validUntil','statement','terms'] as const;
  const rows = f.source.facts.map(row => '<tr>' + columns.map(key => {
    const text = key === 'terms' ? row.terms.join(', ') : row[key];
    return '<td>' + text.replaceAll('&','&amp;').replaceAll('<','&lt;') + '</td>';
  }).join('') + '</tr>');
  const storage = '<h1>Product facts</h1><table><tbody><tr><th>' + columns.join('</th><th>') +
    '</th></tr>' + rows.join('') + '</tbody></table>';
  const page = checkPage({...f.product,market:f.batch.market,pageId:'123'}, {
    id:'123',status:'current',version:f.source.pageVersion,storage,
  },f.review.pageVersion,f.asOf);
  if (!page.row) return { status: page.status === 'CONFLICT' ? 'CONFLICT' : 'VERIFY_FACT', reason: page.reason };
  return { status:'VERIFIED', version:String(page.version), statement:page.row.statement, terms:page.row.terms };
}

function evaluate(scenario: Scenario) {
  const f = fixture(scenario);
  const { batch, review: human, snapshot } = f;
  assert(batch.locale === 'en' || batch.locale === 'id');
  const product: Product = {...f.product, market:batch.market, locale:batch.locale,
    rivals:f.product.rivals.map(r => ({...r,type:'MODEL'}))};
  let analysis;
  try {
    analysis = countMentions(product, batch, scenario.controls?.independentRepeatIds);
  } catch (error) {
    assert.equal(scenario.expected,'INVALID_INPUT', scenario.id + ' ' + String(error));
    assert(error instanceof Error && !(error instanceof TypeError));
    analysis = { counts:{model:0}, validIds:[] as string[], missIds:[] as string[], invalid:true };
  }
  const evidence = approved(f);
  // Earlier gates precede human review. Old reference selections no longer apply to a changed batch.
  const review: Review = {
    schemaVersion:1, sourceVersion:String(human.pageVersion),
    relevance:human.relevanceStatus ? {status:human.relevanceStatus} :
      {status:'SELECTED',attemptIds:human.relevantIds.filter(id => analysis.missIds.includes(id))},
    requirements:[{id:'req1',description:batch.question,fit:human.fit,reason:human.fitReason}],
    page:human.coverage === 'UNANSWERED' ? {status:'UNANSWERED'} :
      {status:human.coverage,...snapshot,overrideReason:human.coverageReason},
  };
  return { product, batch, ...analysis, evidence, review, requirementIds:['req1'] };
}

assert.equal(scenarios.length,29);
const outcomes = new Set<Decision>();
for (const s of scenarios) {
  const input = evaluate(s);
  const {decision,reason} = decide(input);
  assert.equal(decision,s.expected,s.id + ' ' + reason);
  outcomes.add(decision);
  if (decision !== 'READY') assert.throws(() => buildBrief(input));
  else assert.equal(buildBrief(input).fields['Verified fact'],input.evidence.statement);
}
assert.equal(outcomes.size,9);

const original = evaluate(scenarios[0]);
const snapshot = structuredClone(original);
const { review, evidence } = original;
const zero = decide({...original, review:emptyReview(), counts:{model:0}, missIds:['01']});
assert.equal(zero.decision,'NO_SIGNAL');
assert.match(zero.reason,/1 of 5/);
const changed = (edits: Partial<Review>) => decide({...original,review:{...review,...edits}}).decision;
assert.equal(changed(emptyReview()),'REVIEW');
assert.equal(changed({sourceVersion:'old'}),'VERIFY_FACT');
assert.equal(changed({factHash:'stale'}),'VERIFY_FACT');
assert.equal(changed({requirements:[]}), 'REVIEW');
assert.equal(changed({requirements:[{...review.requirements[0],id:'foreign'}]}),'INVALID_INPUT');
assert.equal(changed({requirements:[...review.requirements,...review.requirements]}),'INVALID_INPUT');
assert.equal(changed({relevance:{status:'SELECTED',attemptIds:['01','01']}}),'INVALID_INPUT');
assert.equal(changed({relevance:{status:'SELECTED',attemptIds:['01','03']}}),'INVALID_INPUT');
assert.equal(changed({relevance:{status:'UNSURE'}}),'REVIEW');
const failed = {...review,requirements:[{...review.requirements[0],fit:'NO' as const}]};
assert.equal(changed({...failed,page:{status:'UNANSWERED'}}),'NOT_FIT');
assert.equal(changed({...failed,page:evaluate(scenarios[25]).review.page}),'CONFLICT');
assert.equal(decide({...original,review:failed,evidence:{status:'VERIFY_FACT'}}).decision,'VERIFY_FACT');
assert.equal(decide({...original,review:failed,evidence:{status:'CONFLICT'}}).decision,'CONFLICT');
assert.equal(decide({...original,evidence:{status:'DENIED',reason:'private'}}).reason.includes('private'),false);
assert.deepEqual(matchedTerms('nationwide ＵＳＢ—Ｃ',['wide','USB C']),['USB C']);
const page: PageReview = {status:'MISSING',text:'Wide',capturedAt:'2026-12-18T00:00:00Z'};
assert.equal(changed({page}),'REVIEW');
assert.equal(changed({page:{...page,overrideReason:'Only refers to the packaging.'}}),'READY');
assert.equal(changed({page:{...page,status:'PRESENT',capturedAt:'2026-02-30T00:00:00Z'}}),'REVIEW');
assert.equal(changed({page:{...page,status:'PRESENT',text:'x'.repeat(20001)}}),'REVIEW');

const preview = buildBrief({...original,template:'VERBATIM',summary:'Explain sizing'});
assert.equal(preview.summary,'[DEMO] Explain sizing');
assert.equal(preview.fields['Suggested wording'],evidence.statement);
assert(!JSON.stringify(preview).includes(original.batch.answers[0].text));
assert.throws(() => buildBrief({...original,summary:'Bad\nsummary'}));
assert.throws(() => buildBrief({...original,summary:original.batch.answers[0].text}));
assert.throws(() => buildBrief({...original,template:'CUSTOM' as 'FAQ'}));
assert.throws(() => buildBrief({...original,summary:' '}));
assert.throws(() => buildBrief({...original,summary:'<script>'}));
assert.throws(() => buildBrief({...original,summary:'s'.repeat(256)}));
assert.throws(() => buildBrief({...original,evidence:{...evidence,version:'4'}}));
assert.equal(reviewUpdate(review.page,{...page,status:'PRESENT'},evidence).status,'Page updated');
assert.equal(reviewUpdate(review.page,review.page,evidence).status,'Review needed');
assert.equal(reviewUpdate(review.page,page,{status:'DENIED'}).status,'Verify the fact');
assert.equal(reviewUpdate(review.page,page,evidence).status,'Review needed');
const run = {...original,searchTool:'fixture'};
assert.equal(compareRuns(run,run),'Comparable');
assert.equal(compareRuns(original,original),'Different conditions');
assert.equal(compareRuns(run,{...run,batch:{...run.batch,modelVersion:'Unknown'}}),'Different conditions');
assert.equal(compareRuns(run,{...run,batch:{...run.batch,kind:'USER_SUPPLIED'}}),'Separate samples');
assert.equal(compareRuns(run,{...run,product:{...run.product,model:{name:'Other',aliases:[]}}}),'Different conditions');
assert.deepEqual(original,snapshot);
console.log('GD-07/09/11 local domain checks passed. Executed all 29 reference scenarios, nine outcomes, preview and rechecks with fixture human reviews and local source tables. No live writes.');
