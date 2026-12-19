# GEO Discovery P0 implementation plan

## Implementation plan

**APPROVED · Autoplan gates 1 and 2.** A product marketer checks one model, market, buyer question and primary fact. The outcome is a justified edit, a request for evidence or closure without work. Measure editorial accuracy first. A low mention count cannot explain why the product was omitted.

### What governs the build

- [English PRD](../../PRD.en.md) §§04–18 governs scope, data handling, decision order and acceptance. §§23–26 contain the backlog, contracts, sample data and expected results.
- [Approved design](../designs/focused-guided-review.md) governs the review interaction. Replace the simultaneous comparison in §01 and source tabs in §11 with three steps. Keep the buyer question, model, market and sample, import or live label visible. Preserve access to original evidence by revisiting a step.
- The [wireframe](../designs/User-main-sketch-20261218-001624.html) illustrates navigation. Add the explicit insufficient evidence and uncertainty choices from the reviewed design. Never infer completion from moving forward.

### Delivery order and ownership

A and B first record evidence and remaining hours. Target an internal demonstration on 20 December at 18:00 WIB, conditional on available capacity. The demo alone cannot clear release. Require GD-17, GD-18 and GD-20 before GD-19 submission.

| Work | Builder A · UI and decisions | Builder B · Forge and integrations | Evidence to advance |
| --- | --- | --- | --- |
| GD-01–02 | Define §08 outcomes and A01 using §25 fixtures. | Set up a TypeScript Forge Jira project page, React Custom UI and a resolver for current capabilities. | Agree on the §24 result shape. Record the first real installation separately from fixture results. |
| GD-03–06 | Build setup, two-input Check, editable sample, import, counts and citation inspection. | Validate project context, isolate stored runs, read one Confluence table as the user and capture version and expiry. | Editing an answer changes counts. A second product works. An unauthorized user cannot retrieve evidence. |
| GD-07–10 | Implement the three review steps and editable brief preview. | Resolve supported Jira fields, check access again and reserve the issue scope before creating. | One explicit confirmation produces one visible issue. A stale fact blocks creation. |
| GD-11–14 | Add history, page recheck, keyboard navigation and recoverable error states. | Connect opt-in live search after stale-source checks pass. Enforce cost limits and test failures. | Verify page changes independently of AI counts. Record the live decision and freeze scope. |
| GD-15–20 | Run the paired comparison, prepare the English demo and judge guide. | Rehearse clean installation and verify access with new inputs. | Record results by acceptance ID. Obtain separate release authorization before deployment, sharing or submission. |

### Review behavior

1. **Compare answers.** Count model, brand and competitors separately. Inspect original answers and citations. Confirm two distinct misses with relevant alternatives, even if both name the same competitor. Allow “Too few relevant answers” and “Unsure”.
2. **Check fit.** Show market, approved statement, expiry and source version. Require a reason for Fits, Does not fit or Unsure against every buyer requirement.
3. **Review page.** Inspect pasted text and URL. Accept equivalent wording. Ask for a reason when a matched term is marked missing. Keep conflicting or uncertain claims out of the brief.

Start unanswered. Retain selections when revisiting an unchanged run. A new question or market requires new answers. Alias-only changes reuse answers, recompute counts and reset review. Other source changes invalidate dependent reviews. Recompute on the server in §08 order and show the first applicable reason and next action.

| First matching condition | Outcome |
| --- | --- |
| Invalid or leading question | INVALID_INPUT before a provider call |
| Fewer than three valid answers | NEED_MORE |
| Model in at least half the answers or fewer than two misses | NO_SIGNAL |
| Conflicting facts or contradictory public text | CONFLICT |
| Missing fact, wrong market, unapproved, expired or changed source | VERIFY_FACT |
| Any requirement fails | NOT_FIT |
| Insufficient relevant misses, uncertain fit or incomplete page review | REVIEW |
| Equivalent information present | COVERED |
| All checks pass and the fact is missing | READY |

### Integration boundaries

Keep validation, matching, decisions and brief construction in shared domain modules. Forge resolvers derive access from trusted context. Apply §13 storage limits and §16 retention. Hide stale evidence on access loss. Only send the reviewed public question, language, country and fixed instructions to the live provider. Keep secrets, pasted content and internal facts in Forge.

Only READY opens the preview. Show the approved source, wording, placement, destination and audience. Before writing, reread permissions and source version. Use the §14 atomic reservation across users. Real imports and Live share one production reservation for the same installation, project, product key, market, canonical page and topic. Keep demos separate. Allow edits to the validated summary and approved wording options only. Construct facts and source references on the server. Exercise simultaneous clicks, stale versions and uncertain responses. On an ambiguous write, reconcile with Jira before retrying. Show links only to authorized viewers.

### Validation and schedule

- Reassess the §19 schedule from actual progress. This checkout contains planning artifacts. Forge, Jira, Confluence and live provider behavior still need evidence. Keep P1 work deferred.
- By 20 December 2026, have both builders independently assess the same simulated Runner X counts with three variations. An approved Indonesian Wide option absent from the reviewed page yields READY, Singapore-only approval yields VERIFY_FACT, and existing equivalent copy yields COVERED. Target six correct decisions without coaching and zero incorrect briefs.
- Run all §26 guard cases and record zero false READY results. Follow §17 with Runner X and Desk Eight in opposite orders. Record setup time, help, decision time and provider wait separately. Each builder should reach sample preview within three minutes.
- Require a real clean install, independent import, version change, denied access and duplicate prevention for the corresponding §18 checks. If Live cannot be verified by 20 December, disable it, document GD-12 as deferred and demonstrate import. Treat simulation, internal usability and live verification as separate results.
- After the hackathon, observe 3–5 marketers reviewing recent work. Measure editor acceptance, rework and time spent maintaining facts.


<!-- autoplan-accepted:ceo -->
- Inventory remaining work against capacity and retain release checks. Record manual and guided costs separately from optional live collection.
- Apply these corrections to the summary above. A05 routes missing facts to VERIFY_FACT. Alias-only changes reuse the original answers, recompute counts and reset review. A new question or market needs new answers. READY requires an approved Indonesian claim absent from the reviewed excerpt after every other check passes. Record reasons and requests for help and revise missed blockers before expanding.
- A owns 29 hours and B 28.5 per §23, each with 10–14 hours on Dec 20–21. On Dec 19 subtract evidenced work and add actual partial-day availability per owner. Target Dec 20 18:00 WIB for an internal demo of GD-01–10. If blocked, show the sample internally and record missing integrations. Complete GD-11–15 before release, test unsupported fields with manual fallback, duplicate events without extra billing, keyboard reruns and deletion plus late events (A10–13). Dec 21 target authorized GD-16, then GD-17/18. Dec 22 require GD-20 clearance before authorized GD-19 submission. Missing mandatory evidence means no release.
- For every market use its own approved facts. Indonesia applies only to the Runner X example. The VERIFY_FACT row includes missing facts. A missing claim in that READY example means absent public wording with valid approval. GD-12 may be explicitly deferred under §§19 and 24.
- Forecast demo and release separately. Time both a blocked decision and an edit with unseen variations and sealed reasons. Measure false holds, wrong briefs and help. Compare actual team workflows including approval maintenance.
<!-- /autoplan-accepted:ceo -->

<!-- autoplan-accepted:design -->
- Stop for definitive INVALID_INPUT, NEED_MORE or NO_SIGNAL. Otherwise show pending higher checks before finalizing a lower outcome. Unanswered differs from explicit uncertainty. Allow revisiting a selected quote from fit review. Show Reason unknown without support.
- Offer setup or sample when empty. Announce progress, valid and failed attempts and import fallback. At 360 px stack controls, use visible focus, labeled groups and keyboard navigation. Focus the new heading or first error. Explain reset and potential cost before recollection.
- For COVERED or NOT_FIT show the passage or failed requirement and Close check. For VERIFY_FACT or CONFLICT identify the evidence needed and owner action. REVIEW returns to the unresolved step. Test explanations without coaching.
- Disable creation in flight. Offer manual handoff only for confirmed unsupported fields before submission. On unknown write show Check Jira and suppress both paths until reconciled. Show Open issue only if authorized.
<!-- /autoplan-accepted:design -->

<!-- autoplan-accepted:dx -->
- GD-01 document checkout, locked install and one local fixture command when implemented. Require nonzero exit on failure with case ID, expected, actual and safe remedy on stderr. Record cold time separately. GD-03 provide valid batch-only and invalid full-fixture examples through the importer.
- GD-07 version the review payload. Track relevance as unanswered, insufficient, unsure or selected IDs. Store reasons by stable requirement ID plus page verdict. Round-trip revisit, reject stale hashes, invalidate incompatible reviews and preserve originals.
- Document stable error codes, safe field and expected shape, responsible owner, action, possible effects, retry limit, earliest retry, version and trace ID. Redact raw inputs and hidden keys. WRITE_UNKNOWN permits zero retries pending reconciliation. Keep server provenance, retention limits and authorization mandatory. Document configuration owners and allow lower spending caps.
<!-- /autoplan-accepted:dx -->

<!-- autoplan-accepted:eng -->
- Finalize attempts before evaluating signal. Reject empty requirements, duplicate or foreign IDs and blank page evidence. Bind server validation to current answers, facts, user choices, issue type and exact payload. Recheck permissions and approval before writing.
- Use shared product key across profiles and canonical URL (normalize host, default port and fragment, preserve meaningful variant parameters). Proposed scope combines real imports with live, isolates demo. Build claims and public source fields on server, restrict edits to validated summary and approved wording options. Reject injected content.
- Treat stranded PENDING like UNKNOWN. Keep shared reservation across TTL, crashes and run deletion. Authorized reconciliation links a confirmed issue or permits another reviewed attempt only after confirmed noncreation. A delayed empty search alone is inconclusive.
- Require atomic quota admission, unique attempt claims and conditional results guarded by deletion markers. Reconcile abandoned capacity without replaying uncertain calls. Gate Live on race checks. Coalesce polls per run, stop at terminal or denied states, respect retry timing with jitter. Rehearse ten sessions with slow reads, 403 and 429, one outstanding poll per run per session.

- GD-02 · Before UI polish, run two workers against Forge storage. Demonstrate conditional reservation transitions under interruption, competing reconcilers, quota admission and deletion. Keep affected writes disabled if atomicity is unproven.
- GD-07 · Validate the original question against revised aliases before recounting. A newly leading question yields INVALID_INPUT without a provider call. Preserve the original snapshot. Denied access hides evidence and blocks writes. Missing facts yield VERIFY_FACT unless an established conflict takes priority. Malformed tables require correction.
- GD-10 · Bind each preview to its observed reservation state and generation. Invalidate on closure, replacement or expiry. Match a non-sensitive handoff reference to a verified Jira issue and its scope. Require a definitive rejection or proof of cancellation before dispatch with the original worker terminated before retry. An empty search, missing permission or lost response leaves the hold locked. Check delayed visibility, deletion and stale previews across the 30-day index expiry.
- GD-14 · Split the ten-session rehearsal over two projects sharing one installation. Exercise midnight UTC, abandoned slots and delayed events. Verify the installation limit, bounded reads, no duplicate charge and no resurrected runs.

<!-- /autoplan-accepted:eng -->
### Approved recovery and concurrency requirements

- Require a conditional change from the current reservation generation before POST. Block stale workers. Once submission could have started, require confirmed noncreation and termination of the previous attempt before another generation. Exercise a paused worker, late success and competing reconcilers.
- Only a project administrator with current issue access may reconcile a hold. Check project, scope and permission again before linking, closing or releasing. Reveal only a generic hold to unauthorized viewers. Rehearse mismatched links and revoked access. Confirm closure against Jira, retain the closed index for at most 30 days, and require new evidence and review before reopening work. Test expiry independently from run deletion.
- Detect repeated source observation identifiers even with new row IDs. Equal text alone does not prove duplication. Exercise independent attempts with identical content and repeated imports of one observation.
- Bound polling across sessions per project. Measure downstream calls and latency in the ten-session rehearsal, back off on throttling and keep status separate from protected sources.
- For unsupported fields, reserve the same scope before releasing a manual brief. Hold until reconciled. Race two manual requests and one automatic request. Independent Jira submissions remain outside the app's control.

## Review record

### Capacity and value check

On 19 December, A and B inventory completed GD items with evidence, owner and hours remaining. Compare each owner’s remaining estimates with actual availability through 22 December 18:00 WIB. If behind, protect the sample and independent import through real Confluence verification, controlled Jira creation, recheck and clean installation. Preserve all mandatory checks. Defer GD-12 under the existing fallback if unverified by the 20th. If the remaining work exceeds capacity, flag the submission at risk and withhold release until checks pass.

Use imported answers as the deterministic baseline. B records live collection time, failures and cost per valid answer on 20 December if enabled. A compares manual and guided time including setup and editor corrections. Report collection convenience separately from decision quality.

<!-- autoplan-accepted:ceo -->
- Inventory remaining work against capacity and retain release checks. Record manual and guided costs separately from optional live collection.
- Apply these corrections to the summary above. A05 routes missing facts to VERIFY_FACT. Alias-only changes reuse the original answers, recompute counts and reset review. A new question or market needs new answers. READY requires an approved Indonesian claim absent from the reviewed excerpt after every other check passes. Record reasons and requests for help and revise missed blockers before expanding.
- A owns 29 hours and B 28.5 per §23, each with 10–14 hours on Dec 20–21. On Dec 19 subtract evidenced work and add actual partial-day availability per owner. Target Dec 20 18:00 WIB for an internal demo of GD-01–10. If blocked, show the sample internally and record missing integrations. Complete GD-11–15 before release, test unsupported fields with manual fallback, duplicate events without extra billing, keyboard reruns and deletion plus late events (A10–13). Dec 21 target authorized GD-16, then GD-17/18. Dec 22 require GD-20 clearance before authorized GD-19 submission. Missing mandatory evidence means no release.
- For every market use its own approved facts. Indonesia applies only to the Runner X example. The VERIFY_FACT row includes missing facts. A missing claim in that READY example means absent public wording with valid approval. GD-12 may be explicitly deferred under §§19 and 24.
- Forecast demo and release separately. Time both a blocked decision and an edit with unseen variations and sealed reasons. Measure false holds, wrong briefs and help. Compare actual team workflows including approval maintenance.
<!-- /autoplan-accepted:ceo -->

**Gate 1 approved** · uc1a, d1a, d2a, p1b. Use checkpoints, share production duplicate protection, and limit edits to validated summaries and approved wording. Release depends on evidence.

**External review pending — teammate using Fable 5.2 later.** Review the plan and approved design together. Check §08 precedence, evidence access, duplicate prevention and live claims. Record the reviewed commit, findings and disposition here when available. No external verdict has been received.

### CEO review

Selective expansion · scope score 6 → 8 → 9/10. Six native issues. External consensus unavailable for premises, problem, scope, alternatives, competition and trajectory.
Test whether a traceable decision saves editor rework. A tracker repeats existing tools and leading with copy risks bias. Reuse imports. A shared decision module prevents drift and a server reservation protects concurrent users. Block stale writes, hide inaccessible facts and preserve imports on rate limits. Record reason codes without content and time collection separately. Require A05 and A10–13 before release. Defer P1 and reassess acceptance after interviews.
REALITY: premise-table finding Demand unverified PRD.en.md:91
REALITY: already-done pass Planning artifacts only PRD.en.md:7
REALITY: surface-check finding Forge operations unverified PRD.en.md:359
REALITY: binding-decisions pass Guided review selected docs/designs/focused-guided-review.md:19
REALITY: numbers finding Estimated 29 A and 28.5 B PRD.en.md:557
REALITY: deferred-asks pass No issue linked and P1 deferred PRD.en.md:116
REALITY: pr-count pass Use default one pull request per wave without extra queue cost PRD.en.md:456

REALITY: pr-count pass pr_count=1 default one PR per wave PRD.en.md:456


### DESIGN review

Native critique identified six gaps. No external comparison. Proposed design scores, before usability testing.

| Pass | Score | Finding and decision |
| --- | --- | --- |
| Hierarchy | 8 | Keep question, mode and market above evidence. Inspect selected quotes on request to avoid losing context. |
| States | 6 | Counts alone cannot prove fit. Separate unanswered, uncertain and blocked outcomes. |
| Journey | 7 | Reward correct closure with the evidence and a clear end action. |
| Visual clarity | 8 | Use plain source text and named outcomes. Omit decorative confidence gauges. |
| Consistency | 7 | Use Jira controls and spacing. The sketch supplies layout only. |
| Accessibility | 6 | Replace sketch label navigation with keyboard controls and announce changes. |
| Decisions | 8 | Preserve one active source with a collapsed quote reference. Test context loss with the unseen case. |

<!-- autoplan-accepted:design -->
- Stop for definitive INVALID_INPUT, NEED_MORE or NO_SIGNAL. Otherwise show pending higher checks before finalizing a lower outcome. Unanswered differs from explicit uncertainty. Allow revisiting a selected quote from fit review. Show Reason unknown without support.
- Offer setup or sample when empty. Announce progress, valid and failed attempts and import fallback. At 360 px stack controls, use visible focus, labeled groups and keyboard navigation. Focus the new heading or first error. Explain reset and potential cost before recollection.
- For COVERED or NOT_FIT show the passage or failed requirement and Close check. For VERIFY_FACT or CONFLICT identify the evidence needed and owner action. REVIEW returns to the unresolved step. Test explanations without coaching.
- Disable creation in flight. Offer manual handoff only for confirmed unsupported fields before submission. On unknown write show Check Jira and suppress both paths until reconciled. Show Open issue only if authorized.
<!-- /autoplan-accepted:design -->

### DX review

Eight native findings. External comparison deferred. Planning assessment 5/10. Cold checkout to first fixture result is unmeasured. Proposed target ≤10 minutes with prerequisites installed. Installed sample preview remains ≤3 minutes.

| Stage | Builder need | Check |
| --- | --- | --- |
| Discover | Identify scope | README points to approved plan |
| Install | Know prerequisites | Record tool versions and lockfile |
| First result | Avoid credentials | Local A01 counts match §25 |
| Integrate | Understand boundaries | Import standalone batch |
| Recover | Avoid duplicate work | Follow WRITE_UNKNOWN guide |
| Upgrade | Preserve decisions | Reject stale reviews and explain reset |

“I can run a sample, but I need to know which JSON to paste and whether retrying will create another issue.”

| Dimension | Score | Gap |
| --- | --- | --- |
| Start | 4 | No runnable checkout yet |
| API | 6 | Review payload loses uncertainty |
| Errors | 5 | Retry flag lacks side effect context |
| Documentation | 6 | Fixture differs from import |
| Migration | 4 | Old review shape needs invalidation |
| Environment | 4 | Versions and scripts pending |
| Support | 5 | Identify project and fact owners |
| Measurement | 6 | Distinguish provisioning and preview |

<!-- autoplan-accepted:dx -->
- GD-01 document checkout, locked install and one local fixture command when implemented. Require nonzero exit on failure with case ID, expected, actual and safe remedy on stderr. Record cold time separately. GD-03 provide valid batch-only and invalid full-fixture examples through the importer.
- GD-07 version the review payload. Track relevance as unanswered, insufficient, unsure or selected IDs. Store reasons by stable requirement ID plus page verdict. Round-trip revisit, reject stale hashes, invalidate incompatible reviews and preserve originals.
- Document stable error codes, safe field and expected shape, responsible owner, action, possible effects, retry limit, earliest retry, version and trace ID. Redact raw inputs and hidden keys. WRITE_UNKNOWN permits zero retries pending reconciliation. Keep server provenance, retention limits and authorization mandatory. Document configuration owners and allow lower spending caps.
<!-- /autoplan-accepted:dx -->

### ENG review

Seven native findings, five high. No external consensus. Existing assets are the PRD, reviewed sketch and fixtures. Implementation, migration, clean install and load results are absent. P1 and automatic publication are out of scope.

    Jira page -> resolver (context + permissions) -> domain rules -> scoped storage
                      | -> user-authorized Confluence read -> validated preview
                      | -> shared reservation -> Jira write -> reconciliation
                      + -> quota and attempt claim -> public search -> guarded result

Use one decision.ts for all sources and one canonicalizer in store.ts. UI supplies choices only. Keep the provider outside the decision module. Avoid per-answer Confluence reads. Bound history and payloads by §13 and §16. Record operation, latency, attempt state and trace without source text.

#### Test plan and failure registry

    Fixtures -> domain A01–08 -> UI A12 -> Forge A09–10, A13 -> optional live A11

| Owner / layer | Inject | Required evidence |
| --- | --- | --- |
| A · A01–04 | Baseline, alias collisions, URL, X2, repeated tokens, branded input, 2 valid, 50% target | Counts 1/5, 2/5, 4/5, 3/5. Invalid before collection, insufficient before signal. |
| A · A05–08 | All §26 cases plus conflict with missing approval, empty requirements, negative quotes and equivalent copy | First matching result, no false READY. Use lamp to exclude hardcoding. |
| B · A09 | Switch project, forge owner, revoke between preview and click | No data disclosure or write. Invalidate preview. |
| B · A10 | Concurrent profiles, stale review, crash before and after POST and on save | At most one issue, persistent hold on ambiguity. No blind retry. |
| B · A11 | Ten simultaneous starts, duplicate event, cancellation, midnight UTC, timeout | No excess spend or replay. Verify citations and failures against a live permitted request separately. |
| A · A12 | Keyboard at 360 px, old preview after alias change, changed question, blocked closure | Focus, no stale decisions, readable reason, valid incomparable labels. |
| B · A13 | Delete during final write, read after seven days, clean external install | No resurrection. Independent import and judge sample available. |

All cases pending. Record build, environment, case, expected and actual, elapsed time and sanitized receipt per §26. On failure disable the affected write or Live path and preserve reservations. Rehearse rollback with prior compatible UI and retained server guards before sharing.

REALITY: premise-table finding No installed app evidence PRD.en.md:7
REALITY: already-done pass Existing design and fixtures only PRD.en.md:819
REALITY: surface-check finding Verify permission and issue metadata on target site PRD.en.md:359
REALITY: binding-decisions pass One source at a time docs/designs/focused-guided-review.md:19
REALITY: numbers finding Workload estimated from backlog PRD.en.md:557
REALITY: deferred-asks pass No linked issue and P1 remains deferred PRD.en.md:116
REALITY: pr-count pass pr_count=1 default one PR per wave PRD.en.md:456


<!-- autoplan-accepted:eng -->
- Finalize attempts before evaluating signal. Reject empty requirements, duplicate or foreign IDs and blank page evidence. Bind server validation to current answers, facts, user choices, issue type and exact payload. Recheck permissions and approval before writing.
- Use shared product key across profiles and canonical URL (normalize host, default port and fragment, preserve meaningful variant parameters). Proposed scope combines real imports with live, isolates demo. Build claims and public source fields on server, restrict edits to validated summary and approved wording options. Reject injected content.
- Treat stranded PENDING like UNKNOWN. Keep shared reservation across TTL, crashes and run deletion. Authorized reconciliation links a confirmed issue or permits another reviewed attempt only after confirmed noncreation. A delayed empty search alone is inconclusive.
- Require atomic quota admission, unique attempt claims and conditional results guarded by deletion markers. Reconcile abandoned capacity without replaying uncertain calls. Gate Live on race checks. Coalesce polls per run, stop at terminal or denied states, respect retry timing with jitter. Rehearse ten sessions with slow reads, 403 and 429, one outstanding poll per run per session.

- GD-02 · Before UI polish, run two workers against Forge storage. Demonstrate conditional reservation transitions under interruption, competing reconcilers, quota admission and deletion. Keep affected writes disabled if atomicity is unproven.
- GD-07 · Validate the original question against revised aliases before recounting. A newly leading question yields INVALID_INPUT without a provider call. Preserve the original snapshot. Denied access hides evidence and blocks writes. Missing facts yield VERIFY_FACT unless an established conflict takes priority. Malformed tables require correction.
- GD-10 · Bind each preview to its observed reservation state and generation. Invalidate on closure, replacement or expiry. Match a non-sensitive handoff reference to a verified Jira issue and its scope. Require a definitive rejection or proof of cancellation before dispatch with the original worker terminated before retry. An empty search, missing permission or lost response leaves the hold locked. Check delayed visibility, deletion and stale previews across the 30-day index expiry.
- GD-14 · Split the ten-session rehearsal over two projects sharing one installation. Exercise midnight UTC, abandoned slots and delayed events. Verify the installation limit, bounded reads, no duplicate charge and no resurrected runs.

<!-- /autoplan-accepted:eng -->

## Decision Audit Trail

| Phase | Decision | Reason and alternative |
| --- | --- | --- |
| CEO · uc1 | Forecast by owner before promising release | The calendar assumes completed work. Recheck capacity before dropping anything. |
| Design · automatic | Preserve a collapsed reference to a selected quote | Avoid repeated navigation without returning to a permanent grid. |
| DX · automatic | Explicit dispositions, versioned evidence and action-specific recovery | An empty list or retry flag cannot distinguish user intent or uncertain writes. |
| Engineering · d1 | One production reservation across real channels | Distinct channels can request the same work. |
| Engineering · d2 | Limit factual editing to approved wording | Arbitrary edits can bypass publication approval. |

| Phase | Native findings | Outside review | Consensus |
| --- | --- | --- | --- |
| CEO | 6 including schedule risk | Deferred | N/A |
| Design | 6 including unknown write state | Deferred | N/A |
| DX | 8 including ambiguous payloads | Deferred | N/A |
| Engineering | 7 including crash recovery | Deferred | N/A |

No implementation results are implied. One model family participated. Reassess product fit after 3–5 interviews before adding monitoring or more providers.

### Engineering recheck after gate 1

The shared reservation must cover recovery as well as creation. Six native findings, three high and three medium. Outside review remains deferred. Gate 2 approved uc2a and p1b, including the manual handoff policy.

- Require a conditional change from the current reservation generation before POST. Block stale workers. Once submission could have started, require confirmed noncreation and termination of the previous attempt before another generation. Exercise a paused worker, late success and competing reconcilers.
- Only a project administrator with current issue access may reconcile a hold. Check project, scope and permission again before linking, closing or releasing. Reveal only a generic hold to unauthorized viewers. Rehearse mismatched links and revoked access. Confirm closure against Jira, retain the closed index for at most 30 days, and require new evidence and review before reopening work. Test expiry independently from run deletion.
- Detect repeated source observation identifiers even with new row IDs. Equal text alone does not prove duplication. Exercise independent attempts with identical content and repeated imports of one observation.
- Bound polling across sessions per project. Measure downstream calls and latency in the ten-session rehearsal, back off on throttling and keep status separate from protected sources.
- For unsupported fields, reserve the same scope before releasing a manual brief. Hold until reconciled. Race two manual requests and one automatic request. Independent Jira submissions remain outside the app's control.
