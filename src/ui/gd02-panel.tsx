import React, { useEffect, useState } from 'react';
import { invoke } from '@forge/bridge';
import type { Capabilities, Result } from '../shared/contracts';
import type { IntegrationResult } from '../backend/gd02/integration';
import { verifyTwoInvocations } from '../backend/gd02/two-invocation-driver';
import { forgeReviewTransports } from './gd02-review-transport';
import { reconcileHeldProbe } from '../backend/gd02/held-recovery';

export function Gd02Verification() {
  const [status, setStatus] = useState('Checking availability…');
  const [diagnostic, setDiagnostic] = useState('');
  const [busy, setBusy] = useState(false);
  const [adminReady, setAdminReady] = useState(false);
  useEffect(() => {
    let active = true;
    invoke<Result<Capabilities>>('getCapabilities', {}).then(result => {
      const response = 'ok' in result ? result : result.body;
      if (active) setStatus(response.ok ? response.data.guidance.join(' ') : response.error.message);
    }).catch(() => { if (active) setStatus('Unable to check availability. Try again from Jira.'); });
    return () => { active = false; };
  }, []);
  async function checkAccess() {
    setBusy(true);
    setDiagnostic('Checking access…');
    try {
      const response = await invoke<IntegrationResult>('gd02Inspect', {});
      const result = 'contextVerified' in response ? response : response.body;
      setAdminReady(result.contextVerified && result.browse && result.administer);
      const durations = Object.entries(result.durationsMs).map(([name, ms]) => `${name.startsWith('jiraFields:') ? 'jiraFields page' : name.startsWith('jiraIssueTypes:') ? 'jiraIssueTypes page' : name}: ${ms}ms`).join(', ');
      setDiagnostic(`Project context: ${result.contextVerified ? 'verified' : 'unverified'}. Jira browse: ${result.browse ? 'yes' : 'no'}; create: ${result.create ? 'yes' : 'no'}; administer: ${result.administer ? 'yes' : 'no'}. Issue types checked: ${result.types.length}. Confluence: ${result.confluence}. Durations: ${durations}. Handoffs remain disabled.`);
    } catch { setAdminReady(false); setDiagnostic('The access check could not complete. Check authorization and app consent, then contact the administrator.'); }
    finally { setBusy(false); }
  }
  async function checkStorage() {
    setBusy(true);
    setDiagnostic('Running the isolated storage test…');
    const storageKey = 'viscover-gd02-pending-test';
    const tokens: string[] = [];
    let nonce = '';
    try {
      const pending = localStorage.getItem(storageKey);
      if (pending) { setDiagnostic(`A previous test requires administrator review. Test ID: ${pending}. Do not retry or clean up automatically.`); return; }
      nonce = crypto.randomUUID().replaceAll('-', '');
      // Preserve the non-sensitive nonce before dispatch so a crash cannot silently lose the test key.
      localStorage.setItem(storageKey, nonce);
      const [a, b] = forgeReviewTransports(token => tokens.push(token));
      const result = await verifyTwoInvocations(a, b, nonce);
      if (result.cleanup) localStorage.removeItem(storageKey);
      setDiagnostic(`Test ID: ${nonce}. Creation: ${result.exclusiveCreation}; stale transition rejected: ${result.staleTransitionRejected}; competing reconciliation: ${result.competingReconciliation}; stale deletion rejected: ${result.staleDeletionRejected}; deletion: ${result.deletion}; post-deletion transition rejected: ${result.lateTransitionRejected}; cleanup: ${result.cleanup}. Correlation markers: ${tokens.join(', ')}. Independent execution and interruption require separate platform evidence. Handoffs remain disabled.`);
    } catch { setDiagnostic(`The storage test stopped. ${nonce ? `Test ID: ${nonce}. ` : ''}Its outcome may be uncertain; an administrator must review it before any cleanup or retry.`); }
    finally { setBusy(false); }
  }
  async function checkTimeout() {
    setBusy(true);
    setDiagnostic('Running the timeout probe…');
    try {
      await invoke('gd02TimeoutProbe', {});
      setDiagnostic('The probe returned normally; a timeout was not observed.');
    } catch {
      setDiagnostic('The probe ended without returning. Platform logs must establish whether the invocation timed out. This does not test an in-flight storage request.');
    } finally { setBusy(false); }
  }
  async function checkHeldTimeout() {
    setBusy(true);
    const key = 'viscover-gd02-held-timeout';
    let nonce = '';
    try {
      const pending = localStorage.getItem(key);
      if (pending) { setDiagnostic(`Held probe requires review. Test ID: ${pending}.`); return; }
      nonce = crypto.randomUUID().replaceAll('-', '');
      localStorage.setItem(key, nonce);
      setDiagnostic('Running the held-record timeout probe…');
      await invoke('gd02HeldTimeoutProbe', { nonce });
      setDiagnostic(`Held probe returned normally. Test ID: ${nonce}. Do not reconcile until an administrator reviews the invocation.`);
    } catch {
      setDiagnostic(`Held probe ended without returning. ${nonce ? `Test ID: ${nonce}. ` : ''}Confirm the platform timeout in logs before reconciliation. Do not retry automatically.`);
    } finally { setBusy(false); }
  }
  async function recoverHeldTimeout() {
    setBusy(true);
    const key = 'viscover-gd02-held-timeout';
    const attemptedKey = 'viscover-gd02-held-recovery-attempted';
    try {
      const nonce = localStorage.getItem(key);
      if (!nonce || localStorage.getItem(attemptedKey)) { setDiagnostic('No eligible held probe is available, or a previous recovery requires review.'); return; }
      localStorage.setItem(attemptedKey, nonce);
      const [a, b] = forgeReviewTransports(() => {});
      const cleaned = await reconcileHeldProbe(a, b, nonce);
      if (cleaned) { localStorage.removeItem(key); localStorage.removeItem(attemptedKey); }
      setDiagnostic(`Held probe reconciliation and cleanup: ${cleaned}. ${cleaned ? '' : 'Retain the record for administrator review; do not retry automatically.'} Handoffs remain disabled.`);
    } catch { setDiagnostic('Held probe recovery stopped. Retain the record for administrator review; do not retry automatically.'); }
    finally { setBusy(false); }
  }
  return <main><h1>Viscover</h1><p role="status">{status}</p><section aria-labelledby="gd02-title"><h2 id="gd02-title">Development verification</h2><p>Available only to authorized test accounts. Handoffs remain disabled.</p><button disabled={busy} onClick={checkAccess}>Check access</button>{' '}{adminReady && <><button disabled={busy} onClick={checkStorage}>Run isolated storage test</button>{' '}<button disabled={busy} onClick={checkTimeout}>Run timeout probe</button>{' '}<button disabled={busy} onClick={checkHeldTimeout}>Run held timeout probe</button>{' '}<button disabled={busy} onClick={recoverHeldTimeout}>Reconcile held probe after log review</button></>}<p role="status">{diagnostic}</p></section></main>;
}

