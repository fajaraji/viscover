import assert from 'node:assert/strict';
import { previewIssue } from '../../src/backend/gd08/preview.ts';
import type { IntegrationPort } from '../../src/backend/gd02/integration.ts';
import { samples } from '../../src/ui/gd03-samples.ts';
import { sampleFact } from '../../src/domain/facts.ts';
import { countMentions } from '../../src/domain/mentions.ts';
import type { Review } from '../../src/shared/contracts.ts';

const context = {accountId:'user',cloudId:'site',installContext:'project',extension:{project:{id:'101'}}};
const app = {installationAri:{installationId:'install'}, environmentAri:{environmentId:'local'}};
const {product,batch} = samples[0];
const fact = sampleFact(product,'2026-12-17').row!;
const review: Review = {
  schemaVersion:1, sourceVersion:'3', factHash:'example',
  relevance:{status:'SELECTED',attemptIds:['01','02']},
  requirements:[{id:'size',description:'EU 42',fit:'YES',reason:'Approved'}],
  page:{status:'MISSING',text:'Sizes only',capturedAt:'2026-12-17T00:00:00Z'}
};
const input = { product,batch,review,...countMentions(product,batch),
  evidence:{status:'VERIFIED' as const,statement:fact.statement,version:'3',factHash:'example'} };
const fields = ['summary','description','issuetype','project'];
let reads = 0;
const port: IntegrationPort = {
  async permissions(id) { assert.equal(id,'101'); return {browse:true,create:true,administer:false}; },
  async issueTypes(_,startAt) { return {startAt,total:2,values:[{id:startAt ? '812' : '800',subtask:startAt===0}]}; },
  async fields(_,type,startAt) {
    assert.equal(type,'812');
    return {startAt,total:fields.length,values:[{fieldId:fields[startAt],required:true}]};
  },
  async confluencePage() { throw new Error('Do not use the diagnostic page as evidence'); }
};
const load = async () => { reads++; return input; };
const result = await previewIssue(context, app, port, '812', load, 8000, { reviewHash: 'rev-1', generation: 0 });
assert.equal(result.status,'PREVIEW');
assert.equal(result.handoffEnabled,false);
if (result.status === 'PREVIEW') {
  assert.deepEqual(Object.keys(result.preview).sort(), ['description','issuetype','project','summary']);
  assert.equal(result.preview.issuetype.id,'812');
  assert.equal(result.preview.description.type,'doc');
  assert.equal(result.preview.description.version,1);
  assert.match(result.preview.summary,/^\[DEMO\]/);
  assert.match(result.previewHash,/^[0-9a-f]{64}$/);
  assert.ok(JSON.stringify(result.preview).includes(fact.statement));
  assert.ok(!JSON.stringify(result.preview).includes(batch.answers[0].text));
  // Determinism and sensitivity of previewHash
  const same = await previewIssue(context, app, port, '812', async () => input, 8000, { reviewHash: 'rev-1', generation: 0 });
  assert.equal(same.status, 'PREVIEW');
  assert.equal(same.previewHash, result.previewHash);
  const diffReview = await previewIssue(context, app, port, '812', async () => input, 8000, { reviewHash: 'rev-2', generation: 0 });
  assert.equal(diffReview.status, 'PREVIEW');
  assert.notEqual(diffReview.previewHash, result.previewHash);
  const diffGen = await previewIssue(context, app, port, '812', async () => input, 8000, { reviewHash: 'rev-1', generation: 1 });
  assert.equal(diffGen.status, 'PREVIEW');
  assert.notEqual(diffGen.previewHash, result.previewHash);
  const diffSummary = await previewIssue(context, app, port, '812', async () => ({ ...input, summary: 'Alternate summary' }), 8000, { reviewHash: 'rev-1', generation: 0 });
  assert.equal(diffSummary.status, 'PREVIEW');
  assert.notEqual(diffSummary.previewHash, result.previewHash);
  const diffDesc = await previewIssue(context, app, port, '812', async () => ({ ...input, template: 'VERBATIM' }), 8000, { reviewHash: 'rev-1', generation: 0 });
  assert.equal(diffDesc.status, 'PREVIEW');
  assert.notEqual(diffDesc.previewHash, result.previewHash);
  const typePort: IntegrationPort = {
    ...port,
    async issueTypes(_, startAt) { return { startAt, total: 2, values: [{ id: startAt ? '813' : '812', subtask: false }] }; },
    async fields(_, type, startAt) {
      assert.ok(type === '812' || type === '813');
      return { startAt, total: fields.length, values: [{ fieldId: fields[startAt], required: true }] };
    },
  };
  const diffType = await previewIssue(context, app, typePort, '813', async () => input, 8000, { reviewHash: 'rev-1', generation: 0 });
  assert.equal(diffType.status, 'PREVIEW');
  assert.notEqual(diffType.previewHash, result.previewHash);
}
const denied = { ...port, permissions:async()=>({browse:true,create:false,administer:false}) };
assert.equal((await previewIssue(context, app, denied,'812',load)).status,'DENIED');
assert.equal((await previewIssue({...context,accountId:''},app,port,'812',load)).status,'DENIED');
assert.equal((await previewIssue(context,app,port,'800',load)).status,'UNSUPPORTED');
fields.push('customfield_999');
const manual = await previewIssue(context,app,port,'812',load);
assert.equal(manual.status,'UNSUPPORTED');
assert.equal('preview' in manual,false);
fields.pop();
const slow = {...port, permissions:async()=>new Promise<never>(()=>{})};
assert.equal((await previewIssue(context,app,slow,'812',load,10)).status,'UNAVAILABLE');
assert.equal(reads,1);
const lost = await previewIssue(context,app,port,'812',async()=>({...input,evidence:{status:'DENIED'}}));
assert.equal(lost.status,'DENIED');
assert.equal(JSON.stringify(lost).includes(fact.statement),false);
let checks = 0;
const revoked = { ...port,permissions:async()=>++checks === 1 ? port.permissions('101') : denied.permissions() };
assert.equal((await previewIssue(context,app,revoked,'812',load)).status,'DENIED');
console.log('GD-08 A09/A10 doubles passed: custom type, pagination, permission loss, denied evidence, unsupported field, timeout. No live preview or write.');
