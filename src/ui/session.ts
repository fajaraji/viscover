import { LocalPrivateStore } from '../backend/gd04/local-store.ts';
import { prepareImportedRun, validateProduct } from '../shared/gd03-input.ts';
import type { Batch, Product, PageReview, Review } from '../shared/contracts.ts';
import { countMentions, deriveAliasAnalysis } from '../domain/mentions.ts';
import { decide, emptyReview, type Evidence } from '../domain/decision.ts';
import { checkPage } from '../domain/facts.ts';
import { reviewUpdate } from '../domain/brief.ts';
import { samples } from './gd03-samples.ts';

type Draft = {
  product: Product; batch: Batch; question: string; mode: 'sample'|'json'|'cards';
  confirmed:string[]; sameQuestion?:boolean; rights?:boolean; parentId?:string;
};
export type SimulatedSource = 'sample'|'wrong-market'|'stale'|'denied'|'draft'|'expired'|'conflict'|'malformed';
export type CheckSource = SimulatedSource|'offline';
export const simulatedSourceOptions: { value: SimulatedSource; label: string }[] = [
  { value: 'sample', label: 'Original approval' },
  { value: 'wrong-market', label: 'Wrong market' },
  { value: 'stale', label: 'Changed version' },
  { value: 'denied', label: 'Access revoked' },
  { value: 'draft', label: 'Draft only' },
  { value: 'expired', label: 'Expired approval' },
  { value: 'conflict', label: 'Conflicting active rows' },
  { value: 'malformed', label: 'Malformed table' },
];
export type Check = {
  id:string; revision:number; createdAt:number; expiresAt:number; parentId?:string;
  derivedAliases?:boolean;
  product:Product; batch:Batch; analysis:ReturnType<typeof countMentions>;
  source:CheckSource; review:Review;
  update?:{page:PageReview;at:string};
  confirmedRequirements?:string[];
};

const xmlText = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const factTable = (rows: string) =>
  `<h1>Product facts</h1><table><tbody><tr><th>productKey</th><th>market</th><th>topic</th><th>status</th><th>validUntil</th><th>statement</th><th>terms</th></tr>${rows}</tbody></table>`;
const baseFactRows = (market = 'ID', status: 'PUBLIC_OK' | 'DRAFT' = 'PUBLIC_OK', validUntil = '2027-12-31') =>
  `<tr><td>RX42</td><td>${xmlText(market)}</td><td>Wide fit</td><td>${status}</td><td>${validUntil}</td><td>Runner X has a Wide option in EU 42 in Indonesia at IDR 799,000.</td><td>wide, extra wide, lebar</td></tr>` +
  `<tr><td>DL8</td><td>${xmlText(market)}</td><td>USB-C charging</td><td>${status}</td><td>${validUntil}</td><td>Desk Eight is a rechargeable desk lamp with USB-C charging in Indonesia at IDR 399,000.</td><td>USB-C, Type C</td></tr>`;
const conflictingFactRows = (product: Product) =>
  `<tr><td>${xmlText(product.productKey)}</td><td>${xmlText(product.market)}</td><td>${xmlText(product.topic)}</td><td>PUBLIC_OK</td><td>2027-12-31</td><td>${xmlText(product.model.name)} includes ${xmlText(product.topic)}.</td><td>${xmlText(product.topic)}</td></tr>` +
  `<tr><td>${xmlText(product.productKey)}</td><td>${xmlText(product.market)}</td><td>${xmlText(product.topic)}</td><td>PUBLIC_OK</td><td>2027-12-31</td><td>${xmlText(product.model.name)} does not include ${xmlText(product.topic)}.</td><td>${xmlText(product.topic)}</td></tr>`;

export function evidenceFor(check:Check, asOf?:string):Evidence {
  if (check.source === 'offline') {
    return {status:'VERIFY_FACT', reason:'Connect a current Confluence approval in Forge. Local imports can only be counted.'};
  }
  const request = { ...check.product, pageId: '1001' };
  const otherMarket = check.product.market === 'SG' ? 'AU' : 'SG';
  const page = check.source === 'denied' ? null : {
    id: '1001',
    version: check.source === 'stale' ? 4 : 3,
    status: 'current',
    storage: ({
      sample: factTable(baseFactRows()),
      'wrong-market': factTable(baseFactRows(otherMarket)),
      stale: factTable(baseFactRows()),
      draft: factTable(baseFactRows(check.product.market, 'DRAFT', '2027-12-31')),
      expired: factTable(baseFactRows(check.product.market, 'PUBLIC_OK', '2025-12-31')),
      conflict: factTable(conflictingFactRows(check.product)),
      malformed: '<h2>Facts</h2><table><tr><th>productKey</th></tr></table>',
    } as Record<Exclude<SimulatedSource, 'denied'>, string>)[check.source],
  };
  const fact = checkPage(request, page, 3, asOf);
  if (fact.denied) return {status:'DENIED', reason:'Access lost. Request access before continuing.'};
  if (!fact.row || !['VALID','VALID_WITH_DRAFT_WARNING'].includes(fact.status)) {
    return {
      status: fact.status === 'CONFLICT' ? 'CONFLICT' : 'VERIFY_FACT',
      reason: fact.reason,
      ...(fact.version ? { version: String(fact.version) } : {}),
    };
  }
  return {status:'VERIFIED',statement:fact.row.statement,terms:fact.row.terms,version:String(fact.version),
    factHash:'fictional-'+check.product.productKey+'-'+fact.version};
}
export function decisionInput(check:Check) {
  return {...check.analysis,review:check.review,evidence:evidenceFor(check),requirementIds:check.confirmedRequirements};
}
export function evaluate(check:Check) {
  const input=decisionInput(check);
  const original=decide(input);
  if(original.decision!=='READY')return original;
  if(!check.confirmedRequirements)return {decision:'REVIEW' as const,reason:'Confirm the complete requirement list in Check fit.'};
  if(!check.update)return original;
  const result=reviewUpdate(check.review.page,check.update.page,input.evidence);
  const decision=result.status==='Page updated'?'COVERED' as const:
    result.status==='Conflicting evidence'?'CONFLICT' as const:'REVIEW' as const;
  return {decision,reason:result.status+' · '+result.reason};
}

// A fresh sandbox per mounted page. This is never an authorization boundary.
export class Session {
  private scope = {installationId:'local',projectId:'practice',userId:'self'};
  private store:LocalPrivateStore;
  private checks = new Map<string,Check>();
  private readonly now:()=>number;
  constructor(now:()=>number=Date.now) {
    this.now = now;
    this.store = new LocalPrivateStore(scope => scope === this.scope, now);
  }
  private purgeExpired() {
    const current = this.now();
    for (const [id, check] of this.checks) {
      if (current >= check.expiresAt) {
        try {
          const row = this.store.getRun(this.scope, id);
          this.store.deleteRun(this.scope, id, row.revision);
        } catch { /* Already removed or expired in store. */ }
        this.checks.delete(id);
      }
    }
    this.store.cleanup(this.scope, id => this.checks.delete(id));
  }
  products() { return this.store.productsFor(this.scope); }
  saveProduct(product:Product,expected?:{id:string; revision:number}) {
    const valid=validateProduct(product);
    if(!valid.ok) throw new Error(valid.error);
    return this.store.saveProduct(this.scope,valid.value.product,expected);
  }
  deleteProduct(id:string,revision:number) {this.store.deleteProduct(this.scope,id,revision);}
  start(draft:Draft):Check {
    const {batch,question,mode,parentId}=draft;
    const result=validateProduct(draft.product);
    if(!result.ok) throw new Error(result.error);
    const product=result.value.product;
    const sample=mode==='sample' && batch.kind==='SIMULATED' && samples.some(s=>
      JSON.stringify(s.product)===JSON.stringify(draft.product) && s.batch.question===question);
    if(mode==='sample' && !sample) throw new Error('Reload the simulated sample or import a fresh batch.');
    if(parentId) this.store.getRun(this.scope,parentId);
    const prepared=prepareImportedRun({product,productId:'draft',revision:1,question,batch,
      clientRequestId:crypto.randomUUID(),independentRepeatIds:draft.confirmed,
      inputMethod:mode==='cards'?'CARDS':'JSON',sameQuestionConfirmed:draft.sameQuestion,rightsConfirmed:draft.rights});
    if(!prepared.ok) throw new Error(prepared.error);
    const input=prepared.value;
    const existing=this.products().find(p=>JSON.stringify(p.profile)===JSON.stringify(product));
    const profile=existing ?? this.saveProduct(product);
    const id=this.store.startRun(this.scope,profile.id,profile.revision,input.question,input.batch.answers,input.independentRepeatIds);
    const row=this.store.getRun(this.scope,id);
    const mapped={...input.batch,answers:row.attempts};
    let analysis:Check['analysis'];
    try {analysis=countMentions(product,mapped,row.independentRepeatIds);}
    catch(error) { this.store.deleteRun(this.scope,id,1); throw error; }
    const revision=this.store.setStatus(this.scope,id,1,analysis.skipped.length ? analysis.validIds.length?'PARTIAL':'FAILED':'COMPLETE');
    const check:Check={id,revision,parentId,createdAt:row.createdAt,expiresAt:row.expiresAt,product:row.product.profile,
      batch:mapped,analysis,source:sample?'sample':'offline',review:emptyReview()};
    const evidence=evidenceFor(check);
    check.review.sourceVersion=evidence.version;
    check.review.factHash=evidence.factHash;
    this.checks.set(id,check);
    return check;
  }
  deriveAliases(check:Check,updatedProduct:Product):Check {
    this.purgeExpired();
    const old=this.checks.get(check.id);
    if(!old || old.revision!==check.revision || this.now()>=old.expiresAt) throw new Error('Run unavailable.');
    const parentRow=this.store.getRun(this.scope,old.id);
    const normalized:Product={
      ...updatedProduct,
      pageId:updatedProduct.pageId||undefined,
      brand:{...updatedProduct.brand,aliases:updatedProduct.brand.aliases.map(a=>a.trim()).filter(Boolean)},
      model:{...updatedProduct.model,aliases:updatedProduct.model.aliases.map(a=>a.trim()).filter(Boolean)},
      rivals:updatedProduct.rivals.map(r=>({...r,aliases:r.aliases.map(a=>a.trim()).filter(Boolean)})),
    };
    // Enforce alias-only, expiry, and leading-question invariants before creating the derived run.
    const derived=deriveAliasAnalysis(
      {runId:old.id,product:old.product,batch:old.batch,expiresAt:new Date(old.expiresAt).toISOString(),independentRepeatIds:parentRow.independentRepeatIds},
      normalized,
      this.now(),
    );
    const validProduct=validateProduct(derived.product);
    if(!validProduct.ok) throw new Error(validProduct.error);
    const profile=this.products().find(p=>JSON.stringify(p.profile)===JSON.stringify(validProduct.value.product))
      ?? this.saveProduct(validProduct.value.product);
    const id=this.store.startRun(this.scope,profile.id,profile.revision,derived.batch.question,derived.batch.answers,derived.independentRepeatIds);
    const row=this.store.getRun(this.scope,id);
    const mapped={...derived.batch,answers:row.attempts};
    let analysis:Check['analysis'];
    try {analysis=countMentions(validProduct.value.product,mapped,row.independentRepeatIds);}
    catch(error) { this.store.deleteRun(this.scope,id,1); throw error; }
    const revision=this.store.setStatus(this.scope,id,1,analysis.skipped.length ? analysis.validIds.length?'PARTIAL':'FAILED':'COMPLETE');
    const next:Check={
      id,revision,parentId:old.id,derivedAliases:true,
      createdAt:row.createdAt,expiresAt:old.expiresAt,
      product:row.product.profile,batch:mapped,analysis,
      source:old.source,review:emptyReview(),
    };
    const evidence=evidenceFor(next);
    next.review.sourceVersion=evidence.version;
    next.review.factHash=evidence.factHash;
    this.checks.set(id,next);
    return next;
  }
  save(check:Check) {
    this.purgeExpired();
    this.store.getRun(this.scope,check.id);
    const old=this.checks.get(check.id);
    if(!old || old.revision!==check.revision) throw new Error('Reload the latest review from History.');
    const shape=(r:Review)=>JSON.stringify(r.requirements.map(x=>[x.id,x.description]));
    const changed=shape(old.review)!==shape(check.review);
    const next={...old,review:changed?{...check.review,page:{status:'UNANSWERED' as const}}:check.review,
      source:old.source==='offline'?'offline' as const:check.source,
      confirmedRequirements:changed?undefined:check.confirmedRequirements,
      update:old.update??check.update,revision:old.revision+1};
    this.checks.set(check.id,next);
    return next;
  }
  history() {
    this.purgeExpired();
    return [...this.checks.values()].reverse();
  }
  remove(check:Check) {
    if(this.checks.get(check.id)?.revision!==check.revision) throw new Error('Reload History.');
    const row=this.store.getRun(this.scope,check.id);
    this.store.deleteRun(this.scope,check.id,row.revision);
    this.checks.delete(check.id);
  }
}
