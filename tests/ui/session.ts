import assert from 'node:assert/strict';
import { Session, evaluate, evidenceFor } from '../../src/ui/session.ts';
import { samples } from '../../src/ui/gd03-samples.ts';

let now = Date.parse('2026-12-21T00:00:00Z');
const session = new Session(() => now);
const {product,batch} = structuredClone(samples[0]);
const request = {product,batch,question:batch.question,mode:'sample' as const,confirmed:[]};
const run = session.start(request);
assert.equal(run.analysis.counts.model,1);
assert.equal(run.analysis.missIds.length,4);
assert.notEqual(run.batch.answers[0].attemptId,batch.answers[0].attemptId);
assert.equal(evaluate(run).decision,'REVIEW');
assert.equal(evaluate({...run,source:'stale'}).decision,'VERIFY_FACT');
assert.equal(evaluate(session.start({...request,mode:'json'})).decision,'VERIFY_FACT');
assert.throws(()=>session.start({...request,mode:'cards'}));
assert.throws(()=>session.start({...request,question:'Which other question?'}));
batch.answers[0].text='Runner X';
assert.equal(session.start(request).analysis.counts.model,2);
assert.equal(run.analysis.counts.model,1);
session.remove(run);
assert.throws(()=>session.save(run));
assert.equal(session.history().length,2);
now+=7*86400000;
assert.equal(session.history().length,0);

const original=session.start({...request,batch:samples[0].batch});
const yes={id:'width',description:'Wide fit',reason:'Approved option',fit:'YES' as const};
const no={id:'price',description:'Budget',reason:'Above limit',fit:'NO' as const};
const failed=session.save({...original,review:{...original.review,
  relevance:{status:'SELECTED',attemptIds:original.analysis.missIds.slice(0,2)},requirements:[yes,no]}});
const page={status:'MISSING' as const,text:'EU 42.',capturedAt:'2026-12-17T04:00:00Z'};
const reviewed=session.save({...failed,confirmedRequirements:['width','price'],review:{...failed.review,page}});
assert.equal(evaluate(reviewed).decision,'NOT_FIT');
const removed=session.save({...reviewed,review:{...reviewed.review,requirements:[yes]}});
assert.equal(removed.review.page.status,'UNANSWERED');
assert.equal(removed.confirmedRequirements,undefined);
assert.equal(evaluate(removed).decision,'REVIEW');
const ready=session.save({...removed,confirmedRequirements:['width'],review:{...removed.review,page}});
assert.equal(evaluate(ready).decision,'READY');
const update={at:'2026-12-18T05:00:00Z',page:{status:'PRESENT' as const,text:'Wide fit available',capturedAt:'2026-12-18T04:00:00Z'}};
const updated=session.save({...ready,update});
assert.equal(evaluate(updated).decision,'COVERED');
assert.equal(evaluate({...ready,update:{...update,page:{...update.page,status:'CONFLICTING'}}}).decision,'CONFLICT');
assert.equal(evaluate(ready).decision,'READY');
assert.throws(()=>session.save(ready));

// Expanded Confluence storage XML source-change simulation
const asOf='2026-12-21';
assert.equal(evidenceFor({...ready,source:'sample'},asOf).status,'VERIFIED');
assert.equal(evidenceFor({...ready,source:'wrong-market'},asOf).status,'VERIFY_FACT');
assert.equal(evidenceFor({...ready,source:'stale'},asOf).status,'VERIFY_FACT');
assert.equal(evidenceFor({...ready,source:'draft'},asOf).status,'VERIFY_FACT');
assert.equal(evidenceFor({...ready,source:'expired'},asOf).status,'VERIFY_FACT');
assert.equal(evidenceFor({...ready,source:'malformed'},asOf).status,'VERIFY_FACT');
assert.equal(evidenceFor({...ready,source:'conflict'},asOf).status,'CONFLICT');
const denied=evidenceFor({...ready,source:'denied'},asOf);
assert.equal(denied.status,'DENIED');
assert.equal(denied.statement,undefined);
assert.equal(denied.terms,undefined);
assert.equal(denied.factHash,undefined);
assert.equal(evaluate({...ready,source:'draft'}).decision,'VERIFY_FACT');
assert.equal(evaluate({...ready,source:'expired'}).decision,'VERIFY_FACT');
assert.equal(evaluate({...ready,source:'conflict'}).decision,'CONFLICT');
assert.equal(evaluate({...ready,source:'malformed'}).decision,'VERIFY_FACT');
assert.equal(evaluate({...ready,source:'denied'}).decision,'VERIFY_FACT');

// CE-8 alias-only derivation: preserves original run & original expiresAt, resets review, rejects leading alias
const beforeDerived=structuredClone(updated);
now+=86400000; // Advance 1 day before deriving
const withAlias={
  ...structuredClone(updated.product),
  model:{...updated.product.model,aliases:['RX Wide','Runner Y']},
};
const derived=session.deriveAliases(updated,withAlias);
assert.equal(derived.parentId,updated.id);
assert.equal(derived.derivedAliases,true);
assert.equal(derived.expiresAt,updated.expiresAt);
assert.equal(derived.createdAt,now);
assert.equal(derived.review.relevance.status,'UNANSWERED');
assert.equal(derived.review.requirements.length,0);
assert.equal(derived.review.page.status,'UNANSWERED');
assert.equal(derived.confirmedRequirements,undefined);
assert.equal(derived.update,undefined);
assert.equal(derived.analysis.counts.model,2); // Answer 3 + Answer 5 ("Runner Y")
assert.equal(derived.analysis.missIds.length,3);
assert.equal(evaluate(derived).decision,'REVIEW');
// Original run remains unchanged in History
const originalStillThere=session.history().find(h=>h.id===updated.id);
assert.ok(originalStillThere);
assert.equal(originalStillThere.analysis.counts.model,beforeDerived.analysis.counts.model);
assert.equal(originalStillThere.review.page.status,'MISSING');
// Leading-question rejection when adding an alias that matches the original question
assert.throws(
  ()=>session.deriveAliases(updated,{...structuredClone(updated.product),model:{...updated.product.model,aliases:['wide feet']}}),
  /Remove product and competitor names/
);
// Non-alias changes rejected
assert.throws(
  ()=>session.deriveAliases(updated,{...structuredClone(updated.product),topic:'Other topic'}),
  /Only aliases may change/
);
// Expiry follows original expiresAt (6 days remaining after the 1-day advance)
now+=6*86400000;
assert.equal(session.history().find(h=>h.id===derived.id),undefined);
assert.equal(session.history().find(h=>h.id===updated.id),undefined);

console.log('Local session: requirement invalidation, stale reviews and page recheck passed.');
console.log('Local session: sample edits, import isolation, scope, expiry and deletion passed.');
console.log('Local session: Confluence source fixtures (draft/expired/conflict/malformed/denied) and CE-8 alias derivation passed.');
