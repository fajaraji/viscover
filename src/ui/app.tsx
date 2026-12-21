import React, { useRef, useState } from 'react';
import type { Answer, Batch, Product } from '../shared/contracts';
import { duplicateAttempts, parseImport, validateProduct, validateQuestion } from '../shared/gd03-input';
import { compareRuns } from '../domain/brief';
import { resolvePageId } from '../domain/facts';
import { samples } from './gd03-samples';
import { Session, evaluate, type Check } from './session';
import { ReviewPanel } from './review';
import './style.css';

const TRUSTED_CONFLUENCE_ORIGIN = 'https://viscover.atlassian.net';
const blank: Product = { productKey: '', brand: { name: '', aliases: [] }, model: { name: '', aliases: [] }, rivals: [{ name: '', aliases: [], type: 'MODEL' }], market: '', locale: 'en', topic: '', publicUrl: '' };
const clone = <T,>(value: T): T => structuredClone(value);

const exampleBatch: Batch = {
  schemaVersion: 1,
  kind: 'USER_SUPPLIED',
  channel: 'User export',
  modelVersion: 'Unknown',
  question: 'Which USB-C rechargeable desk lamps under IDR 500,000 can I buy in Indonesia?',
  market: 'ID',
  locale: 'en',
  answers: [
    {
      attemptId: 'lamp-example-1',
      status: 'completed',
      capturedAt: '2026-12-21T12:00:00Z',
      text: 'Lamp One is a rechargeable desk lamp with USB-C charging under IDR 500,000 in Indonesia.',
      citations: [],
    },
    {
      attemptId: 'lamp-example-2',
      status: 'completed',
      capturedAt: '2026-12-21T12:01:00Z',
      text: 'Desk Two offers USB-C charging and sits below IDR 500,000.',
      citations: [],
    },
    {
      attemptId: 'lamp-example-3',
      status: 'completed',
      capturedAt: '2026-12-21T12:02:00Z',
      text: 'Compare Lamp One and Desk Two if you need a compact USB-C desk lamp.',
      citations: [],
    },
  ],
};
const example = JSON.stringify(exampleBatch, null, 2);
const invalidFixture = JSON.stringify({ product: { productKey: 'DL8' }, batch: exampleBatch, review: {} }, null, 2);

export function App({ initialMode = 'sample' }: { initialMode?: 'sample' | 'json' | 'cards' } = {}) {
  const [page, setPage] = useState<'check' | 'products' | 'history' | 'review'>('check');
  const [session] = useState(()=>new Session());
  const [active,setActive] = useState<Check>();
  const [parentId,setParentId] = useState<string>();
  const [editing,setEditing] = useState<{id:string;revision:number}>();
  const [limit,setLimit] = useState(5);
  const [product, setProduct] = useState<Product>(() => clone(samples[0].product));
  const [pageIdError, setPageIdError] = useState('');
  const [question, setQuestion] = useState('');
  const [mode, setMode] = useState<'sample' | 'json' | 'cards'>(initialMode);
  const [batch, setBatch] = useState<Batch | null>(null);
  const [json, setJson] = useState('');
  const [cards, setCards] = useState<Answer[]>([]);
  const [source, setSource] = useState('');
  const [modelVersion, setModelVersion] = useState('Unknown');
  const [sameQuestion, setSameQuestion] = useState(false);
  const [rights, setRights] = useState(false);
  const [confirmed, setConfirmed] = useState<string[]>([]);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [pendingDeleteCheck, setPendingDeleteCheck] = useState<string | null>(null);
  const [pendingDeleteProfile, setPendingDeleteProfile] = useState<string | null>(null);
  const fileGeneration = useRef(0);
  const statusRef = useRef<HTMLDivElement>(null);
  const deleteCheckBtnRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const deleteProfileBtnRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  function announceStatus(text: string) { setIsError(false); setMessage(text); }
  function announceError(text: string, focusId?: string) {
    setIsError(true);
    setMessage(text);
    requestAnimationFrame(() => {
      const target = focusId ? document.getElementById(focusId) : null;
      (target ?? statusRef.current)?.focus();
    });
  }
  function clearEvidence() { fileGeneration.current++; setBatch(null); setJson(''); setCards([]); setConfirmed([]); setSameQuestion(false); setRights(false); }
  function updateProduct(next: Product) { setProduct(next); setPageIdError(''); clearEvidence(); setWarnings([]); announceStatus('Product changed. Previous answers were cleared.'); }
  function navigate(next:typeof page) {
    setMessage(''); setIsError(false); setWarnings([]); setPendingDeleteCheck(null); setPendingDeleteProfile(null); setPage(next);
    requestAnimationFrame(() => (document.getElementById('view-heading') ?? document.getElementById('workspace'))?.focus());
  }
  function chooseSample(index: number) { const s = samples[index]; setEditing(undefined);setParentId(undefined);setProduct(clone(s.product)); setPageIdError(''); setQuestion(s.batch.question); clearEvidence(); setBatch(clone(s.batch)); setMode('sample'); navigate('check'); announceStatus('Sample loaded. These answers are simulated.'); }
  function start(){
    if(!batch)return;
    try {
      const next=session.start({product,question,batch,mode,confirmed,sameQuestion,rights,parentId});
      setActive(next); setParentId(undefined); clearEvidence(); navigate('review');
    } catch(e){announceError(e instanceof Error?e.message:'Check the input and try again.');}
  }
  function rerun(run:Check) {
    clearEvidence();setProduct(clone(run.product));setPageIdError('');setEditing(undefined);setParentId(run.id);
    setQuestion(run.batch.question);
    const matchingSample=run.source!=='offline'?samples.find(s=>s.product.productKey===run.product.productKey):undefined;
    if(matchingSample){setMode('sample');setBatch(clone(matchingSample.batch));}
    else setMode('json');
    navigate('check');announceStatus('New check linked to the original. Edit the simulation or import fresh answers.');
  }
  async function copyText(text: string, label: string) {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard API unavailable');
      await navigator.clipboard.writeText(text);
      announceStatus(`${label} copied to clipboard.`);
    } catch {
      announceStatus(`Clipboard unavailable. Copy the ${label.toLowerCase()} manually from the preview below.`);
    }
  }
  function extractPageId(): string | null {
    const raw = (product.pageId || '').trim();
    if (!raw) { setPageIdError(''); return ''; }
    try {
      const extracted = resolvePageId(raw, TRUSTED_CONFLUENCE_ORIGIN);
      setPageIdError('');
      if (extracted !== product.pageId) {
        updateProduct({ ...product, pageId: extracted });
        announceStatus(`Extracted Confluence page ID ${extracted}.`);
      } else {
        announceStatus(`Valid Confluence page ID ${extracted}.`);
      }
      return extracted;
    } catch (e) {
      const err = e instanceof Error ? e.message : `Enter a numeric page ID or a Confluence page URL under ${TRUSTED_CONFLUENCE_ORIGIN}/wiki/.`;
      setPageIdError(err);
      announceError(err, 'confluence-page-id');
      return null;
    }
  }
  const history=session.history();
  const current=history.find(h=>h.id===active?.id);
  const [,refresh]=useState(0);
  const expires=history.at(-1)?.expiresAt;
  React.useEffect(()=>{
    if(!expires) return;
    const wake=()=>{if(Date.now()>=expires){setActive(a=>a&&a.expiresAt<=Date.now()?undefined:a);refresh(n=>n+1);}};
    const timer=window.setTimeout(wake,Math.max(0,expires-Date.now()+1));
    document.addEventListener('visibilitychange',wake);
    return ()=>{window.clearTimeout(timer);document.removeEventListener('visibilitychange',wake);};
  },[expires]);
  function checkProduct(target: Product = product) {
    const result = validateProduct(target);
    if (!result.ok) { setWarnings([]); announceError(result.error); return false; }
    setWarnings(result.value.warnings); return true;
  }
  function accept(candidate: Batch) {
    const parsed = parseImport(JSON.stringify(candidate), question.trim(), product.market, product.locale);
    if (!parsed.ok) { setBatch(null); announceError(parsed.error); return; }
    setBatch(parsed.value); setConfirmed([]); announceStatus('Answers prepared. Review any repeated text below.');
  }
  function importJson() {
    if (!checkProduct()) return;
    const q = validateQuestion(question, product); if (!q.ok) { announceError(q.error, 'buyer-question'); return; }
    const parsed = parseImport(json, q.value, product.market, product.locale);
    if (!parsed.ok) { setBatch(null); announceError(parsed.error, 'batch-json'); return; }
    accept(parsed.value);
  }
  function importCards() {
    if (!checkProduct()) return;
    const q = validateQuestion(question, product); if (!q.ok) { announceError(q.error, 'buyer-question'); return; }
    if (!sameQuestion || !rights || !source.trim()) { announceError('Enter the source and confirm the shared question and your right to use the answers.', 'card-source'); return; }
    accept({ schemaVersion: 1, kind: 'USER_SUPPLIED', channel: source.trim(), modelVersion: modelVersion.trim() || 'Unknown', question: q.value, market: product.market, locale: product.locale, answers: cards });
  }
  function addCard() { if (cards.length >= 10) return; setBatch(null); setConfirmed([]); setCards([...cards, { attemptId: crypto.randomUUID(), status: 'completed', capturedAt: new Date().toISOString(), text: '', citations: [] }]); }
  function switchMode(next: typeof mode) { clearEvidence(); setMode(next); announceStatus('Previous answers were cleared.'); }
  function saveProfile() {
    const extracted = extractPageId();
    if (extracted === null) return;
    const candidate: Product = { ...product, pageId: extracted || undefined };
    if (!checkProduct(candidate)) return;
    const saved=session.saveProduct(candidate,editing);
    setEditing({id:saved.id,revision:saved.revision});
    setProduct(saved.profile);
    setParentId(undefined);
    switchMode('json');
    navigate('check');
    announceStatus('Profile saved in this tab. Add fresh answers.');
  }
  function cancelDeleteCheck(id: string) {
    setPendingDeleteCheck(null);
    requestAnimationFrame(() => deleteCheckBtnRefs.current.get(id)?.focus());
  }
  function cancelDeleteProfile(id: string) {
    setPendingDeleteProfile(null);
    requestAnimationFrame(() => deleteProfileBtnRefs.current.get(id)?.focus());
  }
  const repeats = batch ? duplicateAttempts(batch.answers) : [];
  const hasUnconfirmed = repeats.some(id => !confirmed.includes(id));
  const field = (label: string, value: string, change: (v: string) => void, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => <label>{label}<input {...props} value={value} onChange={e => change(e.target.value)} /></label>;
  const entity = (kind: 'brand' | 'model', label: string) => <fieldset><legend>{label}</legend>
    {field('Name', product[kind].name, value => updateProduct({ ...product, [kind]: { ...product[kind], name: value } }), { maxLength: 80 })}
    {field('Aliases (comma separated, up to 5)', product[kind].aliases.join(', '), value => updateProduct({ ...product, [kind]: { ...product[kind], aliases: value ? value.split(',').map(x => x.trimStart()) : [] } }))}
  </fieldset>;
  const context = (run: Check) => ({ ...run, searchTool: run.source === 'offline' ? undefined : 'Built-in simulation' });

  return <main>
    <a className="skip-link" href="#workspace">Skip to main content</a>
    <header className="app-header">
      <div className="header-left">
        <h1 className="brand">
          <svg className="brand-mark" viewBox="0 0 32 32" aria-hidden="true">
            <polygon points="1,3 10,3 16,18 22,3 31,3 18,30 14,30" fill="#181b22" />
            <polygon points="16,18 22,3 31,3 18,30 16,30" fill="#1b4d9b" />
          </svg>
          Viscover
        </h1>
        <nav className="main-nav" aria-label="Main navigation">
          <button aria-current={page === 'check' ? 'page' : undefined} onClick={() => navigate('check')}>New check</button>
          <button aria-current={page === 'history' ? 'page' : undefined} onClick={() => navigate('history')}>History</button>
          <button aria-current={page === 'products' ? 'page' : undefined} onClick={() => navigate('products')}>Products</button>
        </nav>
      </div>
    </header>
    <p className="practice-bar"><strong>Local practice</strong><span>Reload clears data. Use fictional or redacted text only. Jira and manual handoffs are disabled.</span></p>
    <div id="workspace" tabIndex={-1}>
    {page === 'review' ? current ? <ReviewPanel key={current.id} check={current} previous={history.find(h => h.id === current.parentId)}
      save={next => { try { setActive(session.save(next)); } catch { navigate('history'); announceError('Check unavailable. Start a new check.'); } }}
      rerun={() => rerun(current)}
      openProducts={() => navigate('products')}
      onClose={msg => { navigate('history'); announceStatus(msg); }}
      onDeriveAliases={updatedProduct => {
        const derived = session.deriveAliases(current, updatedProduct);
        setActive(derived);
        announceStatus('Derived alias analysis created. Original run preserved in History.');
      }} /> : <section className="workspace-surface"><p className="empty-state">Check unavailable. Start a new check.</p></section>
    : page === 'history' ? <section className="workspace-surface">
      <h2 id="view-heading" tabIndex={-1}>History</h2>
      {!history.length && <p className="empty-state">No checks in this tab yet. Start a new check to see it here.</p>}
      {history.slice(0, limit).map(h => {
        const parent = h.parentId ? history.find(p => p.id === h.parentId) : undefined;
        const comparability = parent ? compareRuns(context(parent), context(h)) : null;
        const isConfirming = pendingDeleteCheck === h.id;
        return <article className="history-item" key={h.id}>
          <div className="badge-row">
            <span className="badge">{h.batch.kind === 'SIMULATED' ? 'Simulated' : 'User supplied'}</span>
            {comparability && <span className="badge badge-compare">{comparability}</span>}
            {h.derivedAliases && <span className="badge badge-derived">Derived alias analysis · not an independent rerun</span>}
          </div>
          <small className="meta-line">{new Date(h.createdAt).toLocaleString()} · {h.batch.channel} · Expires {new Date(h.expiresAt).toLocaleString()}</small>
          <h3 className="history-title">{h.product.model.name} · {evaluate(h).decision}</h3>
          <p className="lead">{h.batch.question}</p>
          <div className="actions">
            <button className="primary" onClick={() => { setActive(h); navigate('review'); }}>Open review</button>
            <button onClick={() => rerun(h)}>Run again</button>
            <button className="subtle" ref={el => { if (el) deleteCheckBtnRefs.current.set(h.id, el); else deleteCheckBtnRefs.current.delete(h.id); }}
              aria-expanded={isConfirming}
              onClick={() => setPendingDeleteCheck(isConfirming ? null : h.id)}>Delete check</button>
          </div>
          {isConfirming && <div className="inline-confirm" role="group" aria-label={`Confirm deleting ${h.product.model.name} check`}
            onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); cancelDeleteCheck(h.id); } }}>
            <p>Delete the answers, review and page checks for <strong>{h.product.model.name}</strong>? This cannot be undone. Any existing Jira issue stays in Jira.</p>
            <div className="actions">
              <button className="danger" onClick={() => {
                session.remove(h);
                if (parentId === h.id) setParentId(undefined);
                if (active?.id === h.id) setActive(undefined);
                setPendingDeleteCheck(null);
                announceStatus('Removed ' + h.product.model.name + ' · ' + session.history().length + ' checks remaining.');
                requestAnimationFrame(() => statusRef.current?.focus());
              }}>Confirm delete</button>
              <button onClick={() => cancelDeleteCheck(h.id)}>Cancel</button>
            </div>
          </div>}
        </article>;
      })}
      {limit < history.length && <div className="actions"><button onClick={() => setLimit(limit + 5)}>Show more checks</button></div>}
    </section> : page === 'products' ? <section className="workspace-surface">
      <h2 id="view-heading" tabIndex={-1}>Product profile</h2>
      <p className="lead">Changes remain in this page only. Select a sample or start with a blank profile.</p>
      {session.products().map(p => {
        const isConfirming = pendingDeleteProfile === p.id;
        return <div className="profile-row" key={p.id}>
          <div className="actions">
            <button onClick={() => { updateProduct(clone(p.profile)); setEditing({ id: p.id, revision: p.revision }); setParentId(undefined); setQuestion(''); }}>Edit {p.profile.model.name} · v{p.revision}</button>
            <button className="subtle" ref={el => { if (el) deleteProfileBtnRefs.current.set(p.id, el); else deleteProfileBtnRefs.current.delete(p.id); }}
              aria-expanded={isConfirming}
              onClick={() => setPendingDeleteProfile(isConfirming ? null : p.id)}>Delete {p.profile.model.name}</button>
          </div>
          {isConfirming && <div className="inline-confirm" role="group" aria-label={`Confirm deleting ${p.profile.model.name} profile`}
            onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); cancelDeleteProfile(p.id); } }}>
            <p>Delete profile <strong>{p.profile.model.name}</strong>? Earlier checks keep their own snapshots. Any existing Jira issue stays in Jira.</p>
            <div className="actions">
              <button className="danger" onClick={() => {
                session.deleteProduct(p.id, p.revision);
                setEditing(undefined);
                setPendingDeleteProfile(null);
                updateProduct(clone(blank));
                announceStatus('Profile deleted.');
                requestAnimationFrame(() => statusRef.current?.focus());
              }}>Confirm delete</button>
              <button onClick={() => cancelDeleteProfile(p.id)}>Cancel</button>
            </div>
          </div>}
        </div>;
      })}
      <div className="actions">
        <button onClick={() => chooseSample(0)}>Runner X sample</button>
        <button onClick={() => chooseSample(1)}>Desk Eight sample</button>
        <button className="subtle" onClick={() => { setEditing(undefined); setParentId(undefined); updateProduct(clone(blank)); setQuestion(''); }}>Blank profile</button>
      </div>
      <div className="grid-2">
        {entity('brand', 'Brand')}
        {entity('model', 'Model')}
      </div>
      <fieldset><legend>Competitors</legend>
        {product.rivals.map((rival, index) => <div className="competitor" key={index}>
          <div className="grid-2">
            {field(`Competitor ${index + 1} name`, rival.name, value => updateProduct({ ...product, rivals: product.rivals.map((r, i) => i === index ? { ...r, name: value } : r) }), { maxLength: 80 })}
            <label>Type<select value={rival.type} onChange={e => updateProduct({ ...product, rivals: product.rivals.map((r, i) => i === index ? { ...r, type: e.target.value as 'BRAND' | 'MODEL' } : r) })}><option value="MODEL">Model</option><option value="BRAND">Brand</option></select></label>
          </div>
          {field('Aliases (comma separated)', rival.aliases.join(', '), value => updateProduct({ ...product, rivals: product.rivals.map((r, i) => i === index ? { ...r, aliases: value ? value.split(',').map(x => x.trimStart()) : [] } : r) }))}
          {product.rivals.length > 1 && <button className="subtle" onClick={() => updateProduct({ ...product, rivals: product.rivals.filter((_, i) => i !== index) })}>Remove competitor {index + 1}</button>}
        </div>)}
        <div className="actions"><button disabled={product.rivals.length >= 5} onClick={() => updateProduct({ ...product, rivals: [...product.rivals, { name: '', aliases: [], type: 'MODEL' }] })}>Add competitor</button></div>
      </fieldset>
      <fieldset><legend>Market and source</legend>
        <div className="grid">
          {field('Product key', product.productKey, value => updateProduct({ ...product, productKey: value }))}
          {field('Market (two-letter country code)', product.market, value => updateProduct({ ...product, market: value.toUpperCase() }), { maxLength: 2 })}
          <label>Language<select value={product.locale} onChange={e => updateProduct({ ...product, locale: e.target.value as 'en' | 'id' })}><option value="en">English</option><option value="id">Indonesian</option></select></label>
          {field('Fact topic', product.topic, value => updateProduct({ ...product, topic: value }))}
          <div className="page-id-group">
            <label htmlFor="confluence-page-id">Confluence page ID or URL (optional)</label>
            <div className="page-id-row">
              <input id="confluence-page-id" placeholder="e.g. 123456 or https://viscover.atlassian.net/wiki/..." value={product.pageId || ''} onChange={e => updateProduct({ ...product, pageId: e.target.value })} aria-invalid={!!pageIdError || undefined} />
              <button type="button" onClick={extractPageId}>Extract page ID</button>
            </div>
            {pageIdError && <p role="alert" className="alert">{pageIdError}</p>}
          </div>
          {field('Public page URL', product.publicUrl, value => updateProduct({ ...product, publicUrl: value }), { type: 'url' })}
        </div>
      </fieldset>
      <div className="footer-bar">
        <span className="helper-note">Profiles are saved for this tab session only.</span>
        <button className="primary" onClick={saveProfile}>Save profile</button>
      </div>
    </section> : <section className="workspace-surface">
      <h2 id="view-heading" tabIndex={-1}>New check</h2>
      <p className="lead">Find out which products appear in answers to a buyer’s question, then review the evidence before proposing an edit.</p>
      <div className="grid-2">
        <label>Product<select value={editing?.id ?? '-1'} onChange={e => {
          const saved = session.products().find(p => p.id === e.target.value);
          if (saved) { updateProduct(saved.profile); setEditing({ id: saved.id, revision: saved.revision }); setQuestion(''); setParentId(undefined); switchMode('json'); }
          else if (e.target.value !== '-1') chooseSample(Number(e.target.value));
        }}><option value="-1">Current draft · {product.model.name || 'Untitled'}</option>{samples.map((s, i) => <option key={s.product.productKey} value={i}>{s.product.model.name} sample</option>)}{session.products().map(p => <option key={p.id} value={p.id}>{p.profile.model.name} · v{p.revision}</option>)}</select></label>
        <label>Buyer question<textarea id="buyer-question" rows={3} value={question} onChange={e => { setQuestion(e.target.value); clearEvidence(); announceStatus('Question changed. Previous answers were cleared; import fresh answers.'); }} /></label>
      </div>
      <p className="meta-line">Market: {product.market || 'not set'} · Language: {product.locale} · Source: {mode === 'sample' ? 'Simulated sample' : 'User import'}</p>
      <fieldset><legend>Answer source</legend>
        <div className="segmented">
          <button aria-pressed={mode === 'sample'} onClick={() => switchMode('sample')}>Sample</button>
          <button aria-pressed={mode === 'json'} onClick={() => switchMode('json')}>JSON import</button>
          <button aria-pressed={mode === 'cards'} onClick={() => switchMode('cards')}>Answer cards</button>
        </div>
      </fieldset>
      {mode === 'sample' && <div className="section-block">
        <p className="lead">Sample data is fictional and simulated. Loading a sample also restores its original question and product.</p>
        <div className="actions">
          <button onClick={() => chooseSample(0)}>Load Runner X sample · 5 answers</button>
          <button onClick={() => chooseSample(1)}>Load Desk Eight sample · 3 answers</button>
        </div>
      </div>}
      {mode === 'json' && <div className="section-block">
        <h3>Import a batch</h3>
        <p className="lead">Use a batch-only JSON object, up to 512 KB. The question, market and language must match this check. Remove private customer data.</p>
        <div className="actions template-actions">
          <button type="button" onClick={() => copyText(example, 'Valid 3-answer template')}>Copy valid template</button>
          <button type="button" onClick={() => copyText(invalidFixture, 'Invalid fixture')}>Copy invalid fixture</button>
        </div>
        <details className="panel-details"><summary>Copyable valid 3-answer fictional lamp batch example</summary><p>Three completed fictional answers (Desk Eight style) that immediately pass NEED_MORE. Adjust the question, market and language to match your check.</p><pre>{example}</pre></details>
        <details className="panel-details"><summary>Invalid full fixture example</summary><p>Do not import product or review information. Paste only the batch object.</p><pre>{invalidFixture}</pre></details>
        <label>JSON file<input type="file" accept=".json,application/json" onChange={async e => { const file = e.target.files?.[0]; const generation = ++fileGeneration.current; setBatch(null); setJson(''); setConfirmed([]); if (!file) return; if (file.size > 512 * 1024) { announceError('The file is over 512 KB. Choose a smaller batch.'); return; } try { const value = await file.text(); if (generation !== fileGeneration.current) return; setJson(value); announceStatus('File loaded. Validate it before continuing.'); } catch { if (generation === fileGeneration.current) announceError('Could not read the file. Try again.'); } }} /></label>
        <label>Batch JSON<textarea id="batch-json" rows={10} value={json} onChange={e => { fileGeneration.current++; setJson(e.target.value); setBatch(null); setConfirmed([]); }} /></label>
        <div className="actions"><button onClick={importJson}>Validate JSON</button></div>
      </div>}
      {mode === 'cards' && <div className="section-block">
        <h3>Paste answer cards</h3>
        <p className="lead">Use excerpts you have the right to share. Do not paste customer ticket contents. The app cannot verify that attempts are independent.</p>
        <div className="grid-2">
          {field('Source or channel', source, value => { setSource(value); setBatch(null); }, { id: 'card-source' })}
          {field('Model version, if known', modelVersion, value => { setModelVersion(value); setBatch(null); })}
        </div>
        <label className="check"><input type="checkbox" checked={sameQuestion} onChange={e => { setSameQuestion(e.target.checked); setBatch(null); }} />All answers use the same question and conditions.</label>
        <label className="check"><input type="checkbox" checked={rights} onChange={e => { setRights(e.target.checked); setBatch(null); }} />I have the right to use these answers.</label>
        {cards.map((card, index) => <div className="card" key={card.attemptId}>
          <label>Answer {index + 1}<textarea rows={4} maxLength={12000} value={card.text} onChange={e => { setCards(cards.map(c => c.attemptId === card.attemptId ? { ...c, text: e.target.value } : c)); setBatch(null); setConfirmed([]); }} /></label>
          <button className="subtle" onClick={() => { setCards(cards.filter(c => c.attemptId !== card.attemptId)); setBatch(null); }}>Remove answer {index + 1}</button>
        </div>)}
        <div className="actions"><button onClick={addCard} disabled={cards.length >= 10}>Add answer</button><button onClick={importCards}>Validate cards</button></div>
      </div>}
      {batch && <div className="prepared">
        <h3>Prepared answers</h3>
        <p className="meta-line">{batch.kind === 'SIMULATED' ? 'Simulated sample' : 'User supplied'} · {batch.channel} · {batch.answers.length} answers</p>
        {batch.answers.filter(answer => answer.status === 'completed' && answer.text.trim()).length < 3 && <p className="notice">At least three completed answers are needed; add more answers under the same conditions.</p>}
        {batch.answers.map((answer, index) => <div className="answer" key={answer.attemptId}>
          {mode === 'sample' ? <label>Simulated answer {index + 1}<textarea rows={3} maxLength={12000} value={answer.text} onChange={e => { const value = e.target.value; setBatch({ ...batch, answers: batch.answers.map(a => a.attemptId === answer.attemptId ? { ...a, text: value } : a) }); setConfirmed([]); }} /></label> : <><span className="answer-index">Answer {index + 1}</span><p className="original">{answer.text || `[${answer.status}]`}</p></>}
          {repeats.includes(answer.attemptId) && <label className="check"><input type="checkbox" checked={confirmed.includes(answer.attemptId)} onChange={e => setConfirmed(e.target.checked ? [...confirmed, answer.attemptId] : confirmed.filter(id => id !== answer.attemptId))} />This repeated text is from a distinct observation.</label>}
        </div>)}
        {hasUnconfirmed && <p className="notice">Confirm each repeated answer before continuing.</p>}
        <div className="footer-bar">
          <span className="helper-note">{batch.answers.length} answers ready for review.</span>
          <button className="primary" disabled={hasUnconfirmed} onClick={start}>Check now</button>
        </div>
      </div>}
    </section>}
    </div>
    <div id="status-message" className="status-region" ref={statusRef} tabIndex={-1} role={isError ? 'alert' : 'status'} aria-live={isError ? 'assertive' : 'polite'}>
      {message && <p className={isError ? 'status status-error' : 'status'}>{message}</p>}
      {warnings.map(w => <p className="notice" key={w}>{w}</p>)}
    </div>
  </main>;
}

