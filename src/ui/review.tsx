import React, { useRef, useState } from 'react';
import { decisionUi, type PageReview, type Product, type Requirement, type Review } from '../shared/contracts';
import { decisionInput, evaluate, evidenceFor, simulatedSourceOptions, type Check, type CheckSource } from './session';
import { matchedTerms } from '../domain/decision';
import { buildBrief, reviewUpdate, compareRuns } from '../domain/brief';
import { sampleFact } from '../domain/facts';

const steps=['Compare answers','Check fit','Review page','Brief preview'];
const snapshots:Record<string,string>={
  RX42:'Runner X. Road running shoe. EU sizes 39 to 44. IDR 799,000 in Indonesia. Select your size.',
  DL8:'Desk Eight is a rechargeable desk lamp with USB-C charging in Indonesia at IDR 399,000.'
};
const stopWords=new Set(['the','and','for','with','from','that','this','are','was','have','has','can','will','your','into','about','under','over','come','does','not']);
const handoffStates = [
  { id: 'READY', label: 'READY — preview complete (live handoff disabled)' },
  { id: 'UNSUPPORTED_FIELDS', label: 'UNSUPPORTED_FIELDS — manual export hold warning' },
  { id: 'PENDING', label: 'PENDING — reservation in flight' },
  { id: 'UNKNOWN', label: 'UNKNOWN — uncertain write, admin reconciliation required' },
  { id: 'MANUAL_PENDING', label: 'MANUAL_PENDING — held for admin reconciliation' },
  { id: 'CREATED_AUTHORIZED', label: 'CREATED_AUTHORIZED — simulated created issue (authorized viewer)' },
  { id: 'CREATED_UNAUTHORIZED', label: 'CREATED_UNAUTHORIZED — generic hold (unauthorized viewer)' },
  { id: 'STALE', label: 'STALE — confirmation invalidated after edit' },
] as const;
type HandoffPracticeState = (typeof handoffStates)[number]['id'];

function normalizeWords(text:string):string[] {
  return text.normalize('NFKC').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(w=>w.length>=3&&!stopWords.has(w));
}

function findHypothesisSentence(text:string,rivalHits:{start:number;end:number}[],topicTerms:string[]):string|null {
  if(!rivalHits.length||!topicTerms.length) return null;
  for(const match of text.matchAll(/[^.!?\n]+[.!?]?/g)) {
    const start=match.index??0;
    const end=start+match[0].length;
    const hasRival=rivalHits.some(h=>h.start>=start&&h.end<=end);
    if(!hasRival) continue;
    const sentenceWords=new Set(normalizeWords(match[0]));
    if(topicTerms.some(term=>sentenceWords.has(term))) return match[0].trim();
  }
  return null;
}

function parseUtcDate(value:string):string|null {
  const trimmed=value.trim();
  if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?$/.test(trimmed)) return null;
  const normalized=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(trimmed)?`${trimmed}:00`:trimmed;
  const parsed=new Date(`${normalized}Z`);
  if(!Number.isFinite(parsed.valueOf())) return null;
  const iso=parsed.toISOString();
  return iso.slice(0,16)===normalized.slice(0,16)?iso:null;
}

function parseAliasInput(raw:string):string[] {
  return raw ? raw.split(',').map(x=>x.trim()).filter(Boolean) : [];
}

function SelectedQuotes({check}:{check:Check}) {
  const {batch,analysis,review}=check;
  const selected=review.relevance.status==='SELECTED'?review.relevance.attemptIds:[];
  if(!selected.length) return <p>No answer quotes selected in Step 1 yet.</p>;
  return <div>
    {selected.map(id=>{
      const index=batch.answers.findIndex(a=>a.attemptId===id);
      const answer=batch.answers[index];
      if(!answer) return null;
      const hits=analysis.hits.filter(h=>h.attemptId===id);
      return <article className="quote-item" key={id}>
        <strong>Answer {index+1}</strong>
        <p className="original">{answer.text}</p>
        {hits.length>0&&<small>Matched: {hits.map(h=>h.text).join(', ')}</small>}
      </article>;
    })}
  </div>;
}

function AliasAdjustPanel({check,onDerive}:{check:Check;onDerive:(updated:Product)=>void}) {
  const {product}=check;
  const [brandAliases,setBrandAliases]=useState(product.brand.aliases.join(', '));
  const [modelAliases,setModelAliases]=useState(product.model.aliases.join(', '));
  const [rivalAliases,setRivalAliases]=useState<string[]>(()=>product.rivals.map(r=>r.aliases.join(', ')));
  const [error,setError]=useState('');
  const errorRef=useRef<HTMLParagraphElement>(null);

  function submit() {
    setError('');
    const updated:Product={
      ...product,
      brand:{...product.brand,aliases:parseAliasInput(brandAliases)},
      model:{...product.model,aliases:parseAliasInput(modelAliases)},
      rivals:product.rivals.map((r,i)=>({...r,aliases:parseAliasInput(rivalAliases[i]??'')})),
    };
    try {
      onDerive(updated);
    } catch(e) {
      const msg=e instanceof Error?e.message:'Could not derive alias analysis. Check the aliases and try again.';
      setError(msg);
      requestAnimationFrame(()=>errorRef.current?.focus());
    }
  }

  return <details className="panel-details">
    <summary>Adjust aliases (recount without new answers)</summary>
    <p>Only aliases may change. The original run stays unchanged in History and shares the original 7-day expiry. A derived run resets review decisions and is not an independent rerun.</p>
    <label>Brand aliases for {product.brand.name} (comma separated)<input value={brandAliases} onChange={e=>{setBrandAliases(e.target.value);setError('');}}/></label>
    <label>Model aliases for {product.model.name} (comma separated)<input value={modelAliases} onChange={e=>{setModelAliases(e.target.value);setError('');}}/></label>
    {product.rivals.map((rival,i)=><label key={rival.name}>Competitor aliases for {rival.name} (comma separated)
      <input value={rivalAliases[i]??''} onChange={e=>{const next=[...rivalAliases];next[i]=e.target.value;setRivalAliases(next);setError('');}}/>
    </label>)}
    {error&&<p ref={errorRef} tabIndex={-1} role="alert" className="alert">{error}</p>}
    <button onClick={submit}>Recount with updated aliases</button>
  </details>;
}

function Answers({check,change,openProducts,onDerive}:{check:Check;change:(review:Review)=>void;openProducts:()=>void;onDerive:(updated:Product)=>void}) {
  const {product,batch,analysis,review}=check;
  const [filter,setFilter]=useState('');
  const selected=review.relevance.status==='SELECTED'?review.relevance.attemptIds:[];
  const labels:Record<string,string>={model:product.model.name,brand:product.brand.name};
  product.rivals.forEach((r,i)=>labels['rival'+i]=r.name);
  const evidence=evidenceFor(check);
  const topicTerms=[...new Set([
    ...normalizeWords(product.topic),
    ...(evidence.status==='VERIFIED'&&evidence.terms?evidence.terms.flatMap(normalizeWords):[]),
  ])];
  const lowComparators=analysis.counts.model===0&&analysis.missIds.length<2;
  return <>
    <h3 id="step-heading" tabIndex={-1}>Which answers recommend a suitable alternative?</h3>
    <p className="lead">Select a count to inspect its matches. Negative mentions count too. A miss names an alternative without naming the model.</p>
    <div className="metrics">{Object.entries(labels).map(([key,name])=>
      <button key={key} aria-pressed={filter===key} onClick={()=>setFilter(filter===key?'':key)}>
        <small>{key.startsWith('rival')?'Competitor · '+product.rivals[Number(key.slice(5))].type:key}</small>
        <span>{name}</span><strong>{analysis.counts[key]}/{analysis.validIds.length}</strong>
      </button>)}</div>
    <div className="metrics-summary">
      <span>{analysis.missIds.length} tracked misses · {analysis.skipped.length} excluded · {selected.length} selected</span>
      {filter && <button className="subtle" onClick={()=>setFilter('')}>Show all answers</button>}
    </div>
    {lowComparators&&<div className="notice">
      <p>Tracked misses: {analysis.missIds.length} of {analysis.validIds.length}. Fewer than two answers name a tracked competitor without {product.model.name}.</p>
      <button onClick={openProducts}>Review competitors in Products</button>
    </div>}
    {analysis.warnings.map(w=><p key={w} className="notice">{w}</p>)}
    {batch.answers.map((answer,i)=>{
      const id=answer.attemptId;
      const hits=analysis.hits.filter(h=>h.attemptId===id);
      if(filter&&!hits.some(h=>h.entity===filter)) return null;
      const skipped=analysis.skipped.find(s=>s.attemptId===id);
      const isTargetMention=hits.some(h=>h.entity==='model');
      const isMiss=analysis.missIds.includes(id);
      const isSelected=selected.includes(id);
      const badgeLabel=skipped?'Excluded · '+skipped.reason
        :isTargetMention?`Names ${product.model.name} · Target mention`
        :isMiss?'Tracked miss'
        :'Included (no target/competitor)';
      const badgeClass=skipped?'badge'
        :isTargetMention?'badge badge-target'
        :isMiss?'badge badge-miss'
        :'badge';
      const rivalHits=hits.filter(h=>h.entity.startsWith('rival'));
      const hypothesis=!skipped?findHypothesisSentence(answer.text,rivalHits,topicTerms):null;
      return <article className="answer" key={id}>
        <div className="answer-head"><span className="answer-index">Answer {i+1}</span> <span className={badgeClass}>{badgeLabel}</span></div>
        <p className="original">{answer.text}</p>
        {hypothesis&&<p className="hypothesis"><strong>Hypothesis (not causal proof)</strong> · “{hypothesis}”</p>}
        {!hypothesis&&isMiss&&answer.citations.length===0&&<p className="hypothesis-unknown">Reason unknown without supporting quote.</p>}
        {hits.length>0 && <details><summary>Inspect {hits.length} matches</summary>
          {hits.map((h,j)=><p key={j}>{labels[h.entity]} · {answer.text.slice(Math.max(0,h.start-40),h.start)}<mark>{answer.text.slice(h.start,h.end)}</mark>{answer.text.slice(h.end,h.end+40)}</p>)}</details>}
        <small className="meta-line">{answer.capturedAt}</small>
        {answer.citations.map((url,j)=><p key={j} className="citation">Source {j+1} · {url}</p>)}
        {isMiss&&<label className={`check answer-select-bar${isSelected?' is-selected':''}`}><input type="checkbox" checked={isSelected}
          onChange={e=>change({...review,relevance:{status:'SELECTED',attemptIds:e.target.checked?[...selected,id]:selected.filter(x=>x!==id)}})}/>
          This answer positively recommends a relevant alternative.</label>}
      </article>;
    })}
    <div className="section-block">
      <p className="helper-note">Confirm at least two distinct misses, or record a limitation.</p>
      <div className="actions">{(['INSUFFICIENT','UNSURE'] as const).map(status=>
        <button key={status} aria-pressed={review.relevance.status===status} onClick={()=>change({...review,relevance:{status}})}>
          {status==='UNSURE'?'Unsure':'Too few relevant answers'}</button>)}</div>
    </div>
    <div className="utility-drawer">
      <AliasAdjustPanel key={check.id} check={check} onDerive={onDerive}/>
    </div>
  </>;
}

function Fit({check,change}:{check:Check;change:(review:Review)=>void}) {
  const {review}=check;
  const rows=review.requirements;
  function update(id:string,patch:Partial<Requirement>) {
    change({...review,requirements:rows.map(r=>r.id===id?{...r,...patch}:r)});
  }
  return <>
    <h3 id="step-heading" tabIndex={-1}>Does the product meet every requirement?</h3>
    <p className="lead">List each constraint in the question. Give a reason for each choice. A failed requirement can close the check immediately.</p>
    <details className="panel-details">
      <summary>Selected answer quotes</summary>
      <SelectedQuotes check={check}/>
    </details>
    {rows.map((r,i)=><div className="req-item" key={r.id}>
      <div className="req-head">
        <span className="req-title">Requirement {i+1}</span>
        <button className="subtle" onClick={()=>change({...review,requirements:rows.filter(x=>x.id!==r.id)})}>Remove requirement {i+1}</button>
      </div>
      <div className="grid-2">
        <label>Buyer needs<input maxLength={300} value={r.description} onChange={e=>update(r.id,{description:e.target.value,fit:'UNANSWERED',reason:''})}/></label>
        <label>Supported by the evidence?<select value={r.fit} onChange={e=>update(r.id,{fit:e.target.value as Requirement['fit'],reason:''})}>
          <option value="UNANSWERED">Choose</option><option value="YES">Yes</option><option value="NO">No</option><option value="UNSURE">Unsure</option></select></label>
      </div>
      <label>Reason<input maxLength={1000} value={r.reason} onChange={e=>update(r.id,{reason:e.target.value})}/></label>
    </div>)}
    <div className="actions"><button onClick={()=>change({...review,requirements:[...rows,{id:crypto.randomUUID(),description:'',fit:'UNANSWERED',reason:''}]})}>Add requirement</button></div>
  </>;
}

function PageForm({check,initial,onSave,onEdit,updated=false}:{check:Check;initial:PageReview;onSave:(p:PageReview)=>void;onEdit:()=>void;updated?:boolean}) {
  const saved=initial.status==='UNANSWERED'?null:initial;
  const [text,setText]=useState(saved?.text??'');
  const [date,setDate]=useState(saved?.capturedAt.slice(0,19)??'');
  const [status,setStatus]=useState<PageReview['status']>(initial.status);
  const [reason,setReason]=useState(saved?.overrideReason??'');
  const [dateError,setDateError]=useState('');
  const dateErrorRef=useRef<HTMLParagraphElement>(null);
  const terms=matchedTerms(text,evidenceFor(check).terms??[]);
  const override=terms.length>0&&status==='MISSING';
  function edit(){onEdit();setStatus('UNANSWERED');setReason('');setDateError('');}
  function savePage(){
    if(status==='UNANSWERED') return;
    const iso=parseUtcDate(date);
    if(!iso) {
      setDateError('Enter a valid UTC date and time (YYYY-MM-DDTHH:MM or YYYY-MM-DDTHH:MM:SS).');
      requestAnimationFrame(()=>dateErrorRef.current?.focus());
      return;
    }
    setDateError('');
    onSave({status,text,capturedAt:iso,overrideReason:reason});
  }
  return <fieldset><legend>{updated?'Verify updated page':'Review the public excerpt'}</legend>
    <p className="url-text">{check.product.publicUrl}</p>
    {!updated&&check.source==='sample'&&<div className="actions"><button onClick={()=>{edit();setText(snapshots[check.product.productKey]??'');setDate('2026-12-17T05:10:00');}}>Load simulated page excerpt</button></div>}
    <label>Public text only<textarea rows={5} maxLength={20000} value={text} onChange={e=>{edit();setText(e.target.value);setDate('');}}/></label>
    <div className="grid-2">
      <div>
        <label>Captured at (UTC)<input type="datetime-local" step="1" value={date} onChange={e=>{edit();setDate(e.target.value);}}/></label>
        <button className="subtle" onClick={()=>{edit();setDate(new Date().toISOString().slice(0,19));}}>Use current time</button>
      </div>
      <label>Does this text explain the fact?<select value={status} onChange={e=>{onEdit();setStatus(e.target.value as PageReview['status']);setReason('');}}>
        <option value="UNANSWERED">Choose</option><option value="PRESENT">Present</option><option value="MISSING">Missing from reviewed text</option>
        <option value="CONFLICTING">Conflicting</option><option value="UNSURE">Unsure</option></select></label>
    </div>
    {dateError&&<p ref={dateErrorRef} tabIndex={-1} role="alert" className="alert">{dateError}</p>}
    <p className="helper-note">Matched terms · {terms.join(', ')||'None'}. Equivalent wording counts. Choose Unsure for incomplete evidence.</p>
    <label>Reason {override?'(required for matched wording)':'(optional)'}<input maxLength={1000} value={reason} onChange={e=>{onEdit();setReason(e.target.value);}}/></label>
    <div className="actions"><button className="primary" disabled={!text.trim()||!date||status==='UNANSWERED'||(override&&!reason.trim())}
      onClick={savePage}>
      {updated?'Record page check':'Save coverage'}</button></div>
  </fieldset>;
}

function Brief({check,save,onOpenRecheck}:{check:Check;save:(c:Check)=>void;onOpenRecheck:()=>void}) {
  const [summary,setSummary]=useState('');
  const [template,setTemplate]=useState<'FAQ'|'VERBATIM'>('FAQ');
  const [consent,setConsent]=useState(false);
  const [practiceState,setPracticeState]=useState<HandoffPracticeState>('READY');
  let preview:ReturnType<typeof buildBrief>|undefined;
  try { preview=buildBrief({...decisionInput(check),product:check.product,batch:check.batch,summary:summary||undefined,template}); }
  catch { /* Keep the summary editable while incomplete. */ }
  return <>
    <h3 id="step-heading" tabIndex={-1}>Review the brief</h3>
    <p className="lead">Simulated audience · Anyone who can view the Jira project. No fields will be sent.</p>
    <div className="grid-2">
      <label>Summary<input value={summary} placeholder={preview?.summary} maxLength={255} onChange={e=>{setSummary(e.target.value);setConsent(false);if(practiceState==='READY')setPracticeState('STALE');}}/></label>
      <label>Wording<select value={template} onChange={e=>{setTemplate(e.target.value as typeof template);setConsent(false);if(practiceState==='READY')setPracticeState('STALE');}}>
        <option value="FAQ">Suggested FAQ</option><option value="VERBATIM">Verbatim statement</option></select></label>
    </div>
    {preview?<>
      <div className="brief-preview-box">
        <h4>{preview.summary}</h4>
        <dl>{Object.entries(preview.fields).map(([k,v])=><div className="brief-row" key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      </div>
      <label className="check"><input type="checkbox" checked={consent} onChange={e=>{setConsent(e.target.checked);if(e.target.checked&&practiceState==='STALE')setPracticeState('READY');}}/>I reviewed the claim and project audience</label>
      <div className="actions">
        <button disabled>Create Jira issue</button>
        <button disabled>Manual handoff</button>
        {practiceState==='UNKNOWN'&&<button disabled>Check Jira</button>}
        <button className="subtle" onClick={onOpenRecheck}>Practice page recheck</button>
      </div>
      <p className="helper-note">Both actions require one shared reservation. Manual export would hold it until an administrator resolves the outcome. This preview takes no lock.</p>
      <div className="utility-drawer">
        <details className="panel-details">
          <summary>Practice handoff states (simulation only, no write)</summary>
          <p className="helper-note">Inspect how Viscover displays every GD-09 handoff state. Live writes remain disabled in every state.</p>
          <label>Simulated handoff state
            <select value={practiceState} onChange={e=>setPracticeState(e.target.value as HandoffPracticeState)}>
              {handoffStates.map(s=><option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </label>
          <div className="handoff-state" role="status">
            {practiceState==='READY'&&<p><strong>READY</strong> · Live Jira creation and manual export remain disabled in this build. One shared reservation would protect both paths.</p>}
            {practiceState==='UNSUPPORTED_FIELDS'&&<p><strong>UNSUPPORTED_FIELDS</strong> · Required Jira fields cannot be created automatically. Manual export would still place a shared hold until an administrator reconciles the outcome.</p>}
            {practiceState==='PENDING'&&<p><strong>PENDING</strong> · A reservation is in flight. Both Create Jira issue and Manual handoff stay disabled until the outcome settles.</p>}
            {practiceState==='UNKNOWN'&&<p><strong>UNKNOWN</strong> · The write outcome is uncertain. Both automatic and manual creation are suppressed. Use Check Jira (simulation disabled) — administrator reconciliation is required before retrying.</p>}
            {practiceState==='MANUAL_PENDING'&&<p><strong>MANUAL_PENDING</strong> · Manual handoff is reserved and held pending administrator reconciliation. No duplicate issue can be started.</p>}
            {practiceState==='CREATED_AUTHORIZED'&&<p><strong>CREATED_AUTHORIZED</strong> · Simulated reference: <button disabled>Open issue · VIS-SIM-101</button> (fictional example, no link).</p>}
            {practiceState==='CREATED_UNAUTHORIZED'&&<p><strong>CREATED_UNAUTHORIZED</strong> · A handoff record holds this check. Issue details and links are hidden because you are not authorized to view that Jira issue.</p>}
            {practiceState==='STALE'&&<p><strong>STALE</strong> · Confirmation was invalidated after an edit. Review the updated wording and re-check the audience confirmation box before any handoff.</p>}
          </div>
        </details>
      </div>
    </>:
      <p role="alert" className="alert">Preview unavailable. Clear the summary to restore the default and check the approval.</p>}
  </>;
}

export function ReviewPanel({check,save,previous,rerun,openProducts,onClose,onDeriveAliases}:{
  check:Check;
  save:(c:Check)=>void;
  previous?:Check;
  rerun:()=>void;
  openProducts:()=>void;
  onClose:(message:string)=>void;
  onDeriveAliases:(updated:Product)=>void;
}) {
  const [step,setStep]=useState(0);
  const [resetToken,setResetToken]=useState(0);
  const [recheckOpen,setRecheckOpen]=useState(false);
  const {product,batch,review}=check;
  const change=(r:Review)=>save({...check,review:r,update:undefined});
  const result=evaluate(check);
  const ready=result.decision==='READY';
  const earlyStop=result.decision==='INVALID_INPUT'||result.decision==='NEED_MORE'||result.decision==='NO_SIGNAL';
  const evidence=evidenceFor(check);
  const context=(run:Check)=>({...run,searchTool:run.source==='offline'?undefined:'Built-in simulation'});
  const comparison=previous&&compareRuns(context(previous),context(check));
  const selectedCount=review.relevance.status==='SELECTED'?review.relevance.attemptIds.length:0;
  const failedReq=review.requirements.find(r=>r.fit==='NO'&&r.description.trim()&&r.reason.trim());
  const requirementShape=review.requirements.map(r=>`${r.id}:${r.description}`).join('|');

  function go(i:number){setStep(i);requestAnimationFrame(()=>document.getElementById('step-heading')?.focus()??document.getElementById('step')?.focus());}
  function unresolvedStep():number {
    if(selectedCount<2) return 0;
    if(!review.requirements.length||!check.confirmedRequirements||review.requirements.some(r=>r.fit!=='YES'||!r.description.trim()||!r.reason.trim())) return 1;
    return 2;
  }
  const outcomeClass=ready?'outcome ready'
    :(result.decision==='CONFLICT'?'outcome conflict'
    :result.decision==='VERIFY_FACT'?'outcome verify'
    :earlyStop?'outcome stopped':'outcome');
  const recheckStatus=check.update&&check.update.page.status!=='UNANSWERED'
    ?reviewUpdate(review.page,check.update.page,evidence)
    :null;
  const validUntil=evidence.status==='VERIFIED'?sampleFact(product).row?.validUntil:undefined;
  const labels:Record<string,string>={model:product.model.name,brand:product.brand.name};
  product.rivals.forEach((r,i)=>labels['rival'+i]=r.name);

  return <section className="workspace-surface">
    <small className="meta-line">{batch.kind==='SIMULATED'?'Simulated':'User supplied'} · {batch.channel} · {product.market} · {product.locale} · {product.model.name}</small>
    {check.derivedAliases&&<div className="badge-row"><span className="badge badge-derived">Derived alias analysis · not an independent rerun</span></div>}
    <h2 id="view-heading" tabIndex={-1}>{batch.question}</h2>
    {previous&&<p className="meta-line">{comparison}{comparison!=='Separate samples'&&<> · {new Date(previous.createdAt).toLocaleString()} {previous.analysis.counts.model}/{previous.analysis.validIds.length} vs {new Date(check.createdAt).toLocaleString()} {check.analysis.counts.model}/{check.analysis.validIds.length}. Page changes are evaluated separately.</>}</p>}
    <div className={outcomeClass} role="status">
      <div className="outcome-head"><strong>{result.decision} · {decisionUi[result.decision].label}</strong></div>
      <div className="outcome-reason">{result.reason} {decisionUi[result.decision].action}</div>
      {result.decision==='COVERED'&&review.page.status!=='UNANSWERED'&&<p className="outcome-detail">Confirming passage: “{review.page.text}”</p>}
      {result.decision==='NOT_FIT'&&failedReq&&<p className="outcome-detail">Failed requirement: {failedReq.description} — {failedReq.reason}</p>}
      {(result.decision==='VERIFY_FACT'||result.decision==='CONFLICT')&&<p className="outcome-detail">Owner action: Specification owner updates or reconciles the Confluence <em>Product facts</em> row.</p>}
      {(result.decision==='COVERED'||result.decision==='NOT_FIT'||result.decision==='REVIEW'||(ready&&!check.update))&&<div className="actions outcome-actions">
        {(result.decision==='COVERED'||result.decision==='NOT_FIT')&&<button onClick={()=>onClose(`Closed ${product.model.name} check (${result.decision}).`)}>Close check</button>}
        {result.decision==='REVIEW'&&<button onClick={()=>go(unresolvedStep())}>Go to unresolved step</button>}
        {ready&&!check.update&&<button onClick={()=>setRecheckOpen(v=>!v)}>Practice page recheck</button>}
      </div>}
    </div>

    {(recheckOpen||check.update)&&<article className="recheck-card">
      <h3>Page recheck {check.update?`· ${check.update.at}`:'(simulation only)'}</h3>
      <p>Simulation only. No Jira issue was created. Page verification leaves Jira status unchanged. Original mention count remains {check.analysis.counts.model}/{check.analysis.validIds.length}.</p>
      {review.page.status!=='UNANSWERED'&&<p><strong>Before ·</strong> {review.page.text}</p>}
      {!check.update&&<PageForm key={`recheck-${check.id}-${check.source}`} updated check={check} initial={{status:'UNANSWERED'}} onEdit={()=>{}} onSave={p=>save({...check,update:{page:p,at:new Date().toISOString()}})}/>}
      {check.update&&check.update.page.status!=='UNANSWERED'&&<>
        <p><strong>After ·</strong> {check.update.page.text}</p>
        <p role="status"><strong>{recheckStatus?.status}</strong> · {result.decision} · {recheckStatus?.reason} · Local reviewer · Jira status unchanged.</p>
        <div className="actions"><button onClick={rerun}>Run again</button><button onClick={()=>onClose(`Closed ${product.model.name} check after page recheck (${result.decision}).`)}>Close check</button></div>
      </>}
    </article>}

    {!check.update&&<>
      <div className="step-nav" role="group" aria-label="Review steps">
        {steps.map((name,i)=><button key={name} aria-current={step===i?'step':undefined} disabled={i===3&&!ready} onClick={()=>go(i)}>
          <span className="step-num">{i+1}</span><span>{name}</span>
        </button>)}
      </div>
      <div id="step" tabIndex={-1}>
        {step===0&&<Answers check={check} change={change} openProducts={openProducts} onDerive={onDeriveAliases}/>}
        {(step===1||step===2)&&(
          <div className={`fact${evidence.status==='DENIED'?' fact-denied':''}`}>
            {evidence.status==='DENIED'
              ?<div className="fact-statement">Access lost. Cached evidence is hidden until access is restored.</div>
              :evidence.statement
                ?<><small>SIMULATED · PUBLIC_OK · {product.market} · v{evidence.version}{validUntil?` · Through ${validUntil} UTC`:''}</small><div className="fact-statement">{evidence.statement}</div></>
                :<div className="fact-statement">{evidence.reason}</div>}
          </div>
        )}
        {(step===1||step===2)&&(result.decision==='VERIFY_FACT'||result.decision==='CONFLICT')&&
          <p className="notice">Pending higher check · {result.decision}: {result.reason} Resolve this before continuing.</p>}
        {step===1&&<Fit check={check} change={change}/>}
        {step===1&&review.requirements.length>0&&<label className="check"><input type="checkbox" checked={!!check.confirmedRequirements}
          disabled={review.requirements.some(r=>!r.description.trim())}
          onChange={e=>save({...check,confirmedRequirements:e.target.checked?review.requirements.map(r=>r.id):undefined})}/>
          I listed every buyer requirement. Changing this list clears page coverage.</label>}
        {step===2&&<>
          <h3 id="step-heading" tabIndex={-1}>Review the public page excerpt</h3>
          <details className="panel-details">
            <summary>Full evidence on demand</summary>
            <h4>Mention counts</h4>
            <p>{Object.entries(labels).map(([k,n])=>`${n}: ${check.analysis.counts[k]}/${check.analysis.validIds.length}`).join(' · ')}</p>
            <h4>Selected answer quotes</h4>
            <SelectedQuotes check={check}/>
            <h4>Source details</h4>
            {evidence.status==='DENIED'
              ?<p>Source access revoked. Evidence details are hidden.</p>
              :<p>Source: {check.source} · Status: {evidence.status}{evidence.version?` · v${evidence.version}`:''}{evidence.factHash?` · ${evidence.factHash}`:''}</p>}
          </details>
          <PageForm
            key={`${check.id}::${check.source}::${requirementShape}::${resetToken}`}
            check={check}
            initial={review.page}
            onEdit={()=>{if(review.page.status!=='UNANSWERED')change({...review,page:{status:'UNANSWERED'}});}}
            onSave={page=>change({...review,page})}
          />
        </>}
        {step===3&&ready&&<Brief check={check} save={save} onOpenRecheck={()=>setRecheckOpen(true)}/>}
      </div>
      <div className="footer-bar">
        <div className="footer-bar-group">
          {step>0&&<button onClick={()=>go(step-1)}>Back</button>}
          <button className="subtle" onClick={rerun}>Run again</button>
        </div>
        <div className="footer-bar-group">
          {step<3&&<button className="primary" disabled={earlyStop||(step===2&&!ready)} onClick={()=>go(step+1)}>Next · {steps[step+1]}</button>}
        </div>
      </div>
      <small className="helper-note">Selections saved for this tab. Save coverage before leaving the page step.</small>
      {check.source!=='offline'&&<div className="utility-drawer"><details className="panel-details"><summary>Test a source change</summary>
        <p className="helper-note">Changing the simulated source clears this review and runs real Confluence storage validation.</p>
        <select aria-label="Simulated source" value={check.source} onChange={e=>{
          const source=e.target.value as CheckSource;
          const next={...check,source};
          const fact=evidenceFor(next);
          setResetToken(t=>t+1);
          setRecheckOpen(false);
          save({...next,review:{schemaVersion:1,sourceVersion:fact.version,factHash:fact.factHash,relevance:{status:'UNANSWERED'},requirements:[],page:{status:'UNANSWERED'}},confirmedRequirements:undefined,update:undefined});
          go(0);
        }}>{simulatedSourceOptions.map(opt=><option key={opt.value} value={opt.value}>{opt.label}</option>)}</select>
      </details></div>}
    </>}
  </section>;
}
