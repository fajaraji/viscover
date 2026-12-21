# Viscover P0 implementation plan

## Implementation plan

**APPROVED · Autoplan gates 1 and 2 plus external review amendments A–E.** A product marketer checks one model, market, buyer question and primary fact. The outcome is a justified edit, a request for evidence or closure without work. Measure editorial accuracy first. A low mention count cannot explain why the product was omitted.

### What governs the build

- [English PRD](../../PRD.en.md) §§04–18 governs scope, data handling, decision order and acceptance. §§23–26 contain the backlog, contracts, sample data and expected results.
- [Approved design](../designs/focused-guided-review.md) governs the guided steps. The approved amendments below clarify recovery, fact reminders and release scope.
- The [wireframe](../designs/User-main-sketch-20261218-001624.html) illustrates navigation. Add the explicit insufficient evidence and uncertainty choices from the reviewed design. Never infer completion from moving forward.

### Delivery order and ownership

Adopt a reduced competition scope. Keep sample, independent JSON and card import, one Confluence source, guided decisions, real Jira handoff, history, page verification, comparable reruns and clean installation. Defer Live, its queue, billing and provider-only checks. Keep P1 deferred. Remove Live claims from the app, video, judge guide and submission. Record A11 provider cases as deferred, never passed. Keep input redaction, authorization, deletion and storage limits.

The PRD's 57.5 hours less GD-12's four hours leaves 53.5 under the original estimates. Fable's revised rows sum to 2.5 + 4 + 4 + 3.5 + 4 + 1.5 = 19.5 per person. Compared with the report's assumed 36–48 hours, 39 hours leaves a three-hour deficit to nine hours of headroom before repricing recovery, testing and the longer Forge experiment. A 39-hour fit is unproven. Retaining Gate 2 means no assumption that the cheaper plan fits.

| WIB checkpoint | Owner and required evidence | If missed |
| --- | --- | --- |
| Dec 19 or immediately at kickoff | Both record completed GD items, evidence, remaining hours and available hours by owner. A owns contracts, domain, UI and pure parsing fixtures. B owns trusted context, integration, storage and access. Confirm separate test tenant and accounts. | Reassign pure work. Record any deficit. No automatic site provisioning. |
| Dec 20, 16:00 risk review and 18:00 demo | B proves ordinary-user reads and safe writes. A demonstrates a new import, READY, an evidence hold and a blocked duplicate with B. | If blocked or over four hours behind, prepare an internal sample/import demo. Preserve outstanding requirements and identify unavailable integrations. |
| Dec 21, 12:30 feature freeze | Both stop feature work. Use the earlier of this cutoff and exhaustion of the time reserved for testing and submission. | Fix release blockers only. Do not count an internal demonstration as a release. |
| Dec 21–22 | After separate release authorization, B rehearses clean installation. A records a verified English demo under five minutes. Require GD-17, GD-18 and GD-20 before GD-19. Target Dec 22, 18:00 WIB. | Withhold submission if required evidence is incomplete. |

The local rules PDF §1 lists Dec 22 noon Pacific and judging through Feb 3, 2027 at 17:00 Pacific. These convert to Dec 23 at 03:00 and Feb 4 at 08:00 WIB. Recheck the [organizer rules](https://codegeist2026.devpost.com/rules) before submission. Keep access working through the full window, check media permissions and use staging for later changes.

| Work | Builder A · UI and decisions | Builder B · Forge and integrations | Evidence to advance |
| --- | --- | --- | --- |
| GD-01–02 | Define §08 outcomes and A01 using §25 fixtures. | Set up a TypeScript Forge Jira project page, React Custom UI and a resolver for current capabilities. | Agree on the §24 result shape. Record the first real installation separately from fixture results. |
| GD-03–06 | Build setup, two-input Check, editable sample, import, counts and citation inspection. | Validate project context, isolate stored runs, read one Confluence table as the user and capture version and expiry. | Editing an answer changes counts. A second product works. An unauthorized user cannot retrieve evidence. |
| GD-07–10 | Implement the three review steps and editable brief preview. | Resolve supported Jira fields, check access again and reserve the issue scope before creating. | One explicit confirmation produces one visible issue. A stale fact blocks creation. |
| GD-11, 13–14 | History, recheck, keyboard navigation and recovery. | Exercise permissions, contention, deletion and two-project load. | Freeze features after the mandatory paths are demonstrated or at the cutoff, whichever comes first. |
| GD-15–20 | Run the paired comparison, prepare the English demo and judge guide. | Rehearse clean installation and verify access with new inputs. | Record results by acceptance ID. Obtain separate release authorization before deployment, sharing or submission. |

### Review behavior

Owner-approved §26 clarification: case 4 repeats a mention within one answer; case 9 is a cross-entity alias collision. Reject repeated IDs and collisions; warn on short or generic aliases.

1. **Compare answers.** Count model, brand and competitors separately. Inspect original answers and citations. Confirm two distinct misses with relevant alternatives, even if both name the same competitor. Allow “Too few relevant answers” and “Unsure”.
2. **Check fit.** Show market, approved statement, expiry and source version. Require a reason for Fits, Does not fit or Unsure against every buyer requirement.
3. **Review page.** Inspect pasted text and URL. Accept equivalent wording. Ask for a reason when a matched term is marked missing. Keep conflicting or uncertain claims out of the brief.

Start unanswered. Retain selections when revisiting an unchanged run. A new question or market requires new answers. Alias-only changes reuse answers, recompute counts and reset review. Other source changes invalidate dependent reviews. Recompute on the server in §08 order and show the first applicable reason and next action.

| First matching condition | Outcome |
| --- | --- |
| Invalid or leading question | INVALID_INPUT before counting |
| Fewer than three valid answers | NEED_MORE |
| Model in at least half the answers or fewer than two misses | NO_SIGNAL |
| Different active approved statements for this key, topic and market | CONFLICT |
| Missing fact, wrong market, unapproved, expired or changed source | VERIFY_FACT |
| Page contradicts the verified active fact | CONFLICT |
| Confirmed failed requirement | NOT_FIT even before page capture |
| Insufficient relevant misses, uncertain fit or incomplete page review | REVIEW |
| Equivalent information present | COVERED |
| Verified fact omitted from reviewed page and all checks pass | READY |

### Integration boundaries

Keep validation, matching, decisions and brief construction in shared domain modules. Derive access from resolver context. Apply PRD §§13 and 16. No external provider in this build.

Only READY opens preview. Show destination and audience. Bind confirmation to the exact server-built payload. Use the same reservation for real imports and future Live. Isolate demo data.

### Shared contracts and guided review

- **I-01** Follow PRD §05. Require HTTPS, reject credentials and any query delimiter with an explanation. Remove fragments and normalize host and default port. Preserve meaningful paths. For query-only variants request a stable page or mark unsupported. Never silently merge variants. Keep installation, project, shared product key, market, page, topic and demo boundary in reservation scope.
- **I-02** Generate verified facts, counts, placement, source version and review criteria on the server. Allow a validated summary and choices from fixed templates filled with the exact approved statement. Include a verbatim fallback. No extra Confluence column. Align §§09, 24, 28 and the video with wording selection. Any edit invalidates confirmation.
- **I-03, I-04, I-09** Define one versioned shared contract before GD-03/04. Step 1 records unanswered, insufficient, unsure or selected distinct attempt IDs. Step 2 has the reviewer confirm a nonempty list of requirements from the question. Assign stable IDs once per run, record fit and reason per ID and derive overall fit. Reject foreign or repeated IDs. Step 3 records coverage, text, capture time and override reason. Save early states without page data. Require text and time for a submitted coverage decision. Add capability, explicit manual handoff and reconciliation operations to §24 with server-derived ownership, expected revision and safe recovery errors.
- **I-07** Restore New check, History and Products. Use real buttons, labeled controls, focus management and progress announcements. Show Answer 3 as a valid target mention outside the miss list. Add insufficient and unsure choices, page text/date and conditional override reason. Show a read-only approved fact above the page, with full evidence on demand. Test keyboard use at 360 px. Accept a numeric page ID or extract one from a trusted site URL without fetching arbitrary URLs. Offer template copy and a clearly marked lamp example. Keep independent import in the judge rehearsal.


1. Keep INVALID_INPUT, NEED_MORE and NO_SIGNAL in order on finalized observations. **CE-5** When the target has no mentions and fewer than two tracked misses, display the actual comparator count and offer to review competitors. Avoid inferring untracked mentions.
2. **I-08 / CE-1** Check access first. On denial hide evidence and block writes. For readable current data, compare only matching product, market and topic rows with PUBLIC_OK and inclusive UTC validity. Distinct active statements give CONFLICT. Flag an accompanying inactive draft without using it as evidence. Missing valid approval, changed version or malformed table gives VERIFY_FACT with a corrective action. Only a verified fact can conflict with public wording. Keep established conflicts above fit.
3. **CE-2** A confirmed failed requirement allows NOT_FIT without collecting page text if no higher blocker applies. Unresolved relevance, fit or coverage gives REVIEW. Pending earlier checks stay provisional. Equivalent meaning gives COVERED. READY requires two qualifying distinct misses, all requirements met, valid evidence and confirmed missing wording. Require a reason for overriding a matched term.
4. **CE-3, CE-4** Count mentions independently of sentiment. Require explicit human confirmation that each selected alternative is positively recommended and relevant. Reject repeated source observation IDs. Warn on normalized duplicate text and require confirmation of independent attempts under the same conditions. Distinct attempts can agree verbatim. This cannot establish the authenticity of pasted data.
5. **CE-6, CE-7** Keep visible Markdown labels. Exclude URL destinations and bare domains, then normalize NFKC, case, punctuation and whitespace. Match bounded tokens once per entity per answer. Count a literal brand token within a model name, never infer an absent brand. Reject cross-entity collisions. Warn on short or generic aliases and show matched contexts.

### Storage proof and safe recovery

**I-05, I-06** Preview alone takes no lock. For unsupported required fields, explain the hold before explicit manual export. Acquire the same reservation as automatic creation before handing out the actionable brief. Keep manual work pending until reconciled. Users may supply a candidate issue key. Only a project administrator with current access may reconcile. Verify scope, reference and permissions. Reveal no inaccessible issue data. Independent manual submissions outside the app remain possible.

The [KVS API](https://developer.atlassian.com/platform/forge/storage-reference/kvs-api/) documents first-writer protection and asynchronous expiry. [Standard transactions](https://developer.atlassian.com/platform/forge/storage-reference/kvs-transactions/) do not establish the required conditional transitions. Use a GD-02 experiment with [conditional entity transactions](https://developer.atlassian.com/platform/forge/storage-reference/entities-transactions/) for shared state. Keep ordinary private records in KVS. Prove the actual key layout and supported transaction operations before choosing the backend. If the experiment fails, block affected handoffs and re-estimate. Never simulate safe execution with an unconditional read followed by overwrite.

Bind each preview to observed generation, permissions, source and exact payload. Claim atomically without active TTL. Recheck evidence and issue fields before sending. Permit one POST per generation. Preserve a non-sensitive reference in Jira. A known success records CREATED. A crash, timeout, ambiguous response or stranded worker keeps the scope held. A 60-second timer may prompt investigation only. [Jira search can lag](https://developer.atlassian.com/cloud/jira/platform/search-and-reconcile/). A negative search cannot release the hold. Require conclusive rejection or proven cancellation before dispatch and a terminated original attempt before retry. Otherwise keep UNKNOWN and allow authorized linking only.

Keep Page updated separate from Jira CLOSED. Confirm the linked issue and completed Jira status with an authorized administrator. Require new evidence and review before another generation. Invalidate stale previews through closure, deletion, index expiry and recreation. Retain closed links at most 30 days. Scope paged history by installation, project and user. Enforce seven-day access expiry on reads and retain cleanup until deletion is proven.

- **Owner-approved Amendment `D-Alt` (21 Dec 2026):** Supersedes the unobservable in-flight KVS completion prerequisite with a fail-closed two-phase custom-entity reservation (`src/backend/gd10/forge-reservation.ts`, `tests/gd10-forge-adapter.ts`): strict conditional transactions (`createExclusive`, `conditionalSet`, `conditionalDelete`), no active TTL, `FORGE_HARD_INVOCATION_CEILING_MS = 30_000` (25 s timeout + 5 s clock-skew margin), 5-condition `ADMIN_VERIFIED_NONCREATION` release (`EMPTY_SEARCH` rejected), fail-closed `PENDING` on post-dispatch failure, and 30-day closed retention requiring fresh `evidenceHash` and `reviewHash` to reopen. Live Forge wiring and Jira writes remain disabled pending separate authorization. See [Owner Decisions Addendum](../reviews/autoplan-reconciliation.md#owner-decisions-addendum-21-december-2026).

### Validation and schedule

- Reassess the §19 schedule from actual progress. This checkout contains planning artifacts. Forge, Jira, Confluence and live provider behavior still need evidence. Keep P1 work deferred.
- By 20 December 2026, have both builders independently assess the same simulated Runner X counts with three variations. An approved Indonesian Wide option absent from the reviewed page yields READY, Singapore-only approval yields VERIFY_FACT, and existing equivalent copy yields COVERED. Target six correct decisions without coaching and zero incorrect briefs.
- Run all §26 guard cases and record zero false READY results. Follow §17 with Runner X and Desk Eight in opposite orders. Record setup time, help, decision time and provider wait separately. Each builder should reach sample preview within three minutes.
- **GD-02/06/08** Verify Jira project context, user-scoped Confluence reads, required scopes and compatibility on actual sites. Check project-specific browse/create permissions, paginated issue types and required fields, and request durations under slow reads. Revalidate on write. Use a non-executing storage parser with external entity resolution disabled. Test the seven columns, heading, nested text, entities, dates, status macros, version changes, malformed or multiple tables and noncurrent pages. Require actionable row/column errors.
- **GD-14** Keep all 29 reference cases plus CE-1–8. Cover invalid URLs, unsafe text, oversized imports, access loss, concurrent users, manual versus automatic races, interrupted writes, hidden issues, delayed visibility, two reconcilers, stale generations, expiry and deletion. Keep ten sessions across two projects for active paths. Defer queue, midnight quota and paid retry cases with Live. Before any future provider rollout, verify consent, retention, real citations, budgets, attempt admission and redelivery without double charging.
- **GD-15/18** Keep the six internal decisions, three-minute installed preview target and a timed blocked decision. Separately record a cold install via the sharing link on a second site with admin and ordinary member roles. Demonstrate Jira-only sample, independent import, connected approval revocation, one real task, duplicate prevention, recheck and deletion. Record commit, environment, result and sanitized evidence. No runtime pass is claimed here.
- **Owner-approved Scope Exception `S-01` (21 Dec 2026):** Because only `viscover.atlassian.net` is available, GD-18 may rehearse fresh-project installation in a disposable Jira project on `viscover.atlassian.net` with authorized admin and ordinary-member accounts. Residual risk: external second-tenant cold install from the outside-team distribution link remains untested by the team and must be disclosed honestly. See [Owner Decisions Addendum](../reviews/autoplan-reconciliation.md#owner-decisions-addendum-21-december-2026).
- After the hackathon, observe 3–5 marketers reviewing recent work. Measure editor acceptance, rework and time spent maintaining facts.


<!-- autoplan-accepted:ceo -->
- Inventory completed work and remaining hours per owner. GD-12 is deferred. Keep all mandatory release checks.
- Use market-specific approval. For Runner X the approved Indonesian width must be absent from the page to qualify for READY. Record reasons and requests for help.
- Follow the checkpoints above. Require GD-17, GD-18 and GD-20 before GD-19. Withhold release if required checks fail.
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
- Finalize attempts before evaluating signal. Reject empty requirements, duplicate or foreign IDs and blank page evidence when coverage is submitted. Bind server validation to current answers, facts, user choices, issue type and exact payload. Recheck permissions and approval before writing.
- Use shared product key across profiles and canonical URL (normalize host, default port and fragment, reject credentials and query parameters). Production scope combines real imports with future Live, isolates demo. Build claims and public source fields on server, restrict edits to validated summary and approved wording options. Reject injected content.
- Treat stranded PENDING like UNKNOWN. Keep shared reservation across TTL, crashes and run deletion. Authorized reconciliation links a confirmed issue or permits another reviewed attempt only after confirmed noncreation. A delayed empty search alone is inconclusive.
- Guard result writes against deletion. Coalesce status polls, stop on terminal or denied states, respect retry timing and bound reads per project.

- GD-02 · Before UI polish, run two workers against Forge storage. Demonstrate conditional reservation transitions under interruption, competing reconcilers, and deletion. Keep affected writes disabled if atomicity is unproven.
- GD-07 · Validate the original question against revised aliases before recounting. A newly leading question yields INVALID_INPUT without a provider call. Preserve the original snapshot. Denied access hides evidence and blocks writes. Missing facts yield VERIFY_FACT unless an established conflict takes priority. Malformed tables require correction.
- GD-10 · Bind each preview to its observed reservation state and generation. Invalidate on closure, replacement or expiry. Match a non-sensitive handoff reference to a verified Jira issue and its scope. Require a definitive rejection or proof of cancellation before dispatch with the original worker terminated before retry. An empty search, missing permission or lost response leaves the hold locked. Check delayed visibility, deletion and stale previews across the 30-day index expiry.
- GD-14 · Rehearse ten sessions across two projects with slow reads, 403, 429 and delayed events. Check bounded calls and no resurrected runs. Reserve billable retries and UTC quota tests for future GD-12.

<!-- /autoplan-accepted:eng -->
### Approved recovery and concurrency requirements

- Require a conditional change from the current reservation generation before POST. Block stale workers. Once submission could have started, require confirmed noncreation and termination of the previous attempt before another generation. Exercise a paused worker, late success and competing reconcilers.
- Only a project administrator with current issue access may reconcile a hold. Check project, scope and permission again before linking, closing or releasing. Reveal only a generic hold to unauthorized viewers. Rehearse mismatched links and revoked access. Confirm closure against Jira, retain the closed index for at most 30 days, and require new evidence and review before reopening work. Test expiry independently from run deletion.
- Detect repeated source observation identifiers even with new row IDs. Equal text alone does not prove duplication. Exercise independent attempts with identical content and repeated imports of one observation.
- Bound polling across sessions per project. Measure downstream calls and latency in the ten-session rehearsal, back off on throttling and keep status separate from protected sources.
- For unsupported fields, reserve the same scope before releasing a manual brief. Hold until reconciled. Race two manual requests and one automatic request. Independent Jira submissions remain outside the app's control.

## Review record

### External review disposition

The owner approved amendments A–E. All 15 findings are reconciled in the [decision register](../reviews/autoplan-reconciliation.md). The implementation section governs the build. Paired Autoplan blocks below preserve the review history.


<!-- autoplan-accepted:ceo -->
- Inventory completed work and remaining hours per owner. GD-12 is deferred. Keep all mandatory release checks.
- Use market-specific approval. For Runner X the approved Indonesian width must be absent from the page to qualify for READY. Record reasons and requests for help.
- Follow the checkpoints above. Require GD-17, GD-18 and GD-20 before GD-19. Withhold release if required checks fail.
- Forecast demo and release separately. Time both a blocked decision and an edit with unseen variations and sealed reasons. Measure false holds, wrong briefs and help. Compare actual team workflows including approval maintenance.
<!-- /autoplan-accepted:ceo -->

**Gate 1 approved** · uc1a, d1a, d2a, p1b. Use checkpoints, share production duplicate protection, and limit edits to validated summaries and approved wording. Release depends on evidence.

**Review complete.** The external assessment is conditional on implementation evidence. No release approval was granted.

### CEO review

Selective expansion · scope score 6 → 8 → 9/10. Six native issues. External consensus unavailable for premises, problem, scope, alternatives, competition and trajectory.
Test whether a traceable decision saves editor rework. A tracker repeats existing tools and leading with copy risks bias. Reuse imports. A shared decision module prevents drift and a server reservation protects concurrent users. Block stale writes, hide inaccessible facts and preserve imports on rate limits. Record reason codes without content and time collection separately. Require A05 and A10–13 before release. Defer P1 and reassess acceptance after interviews.
REALITY: premise-table finding Demand unverified PRD.en.md:91
REALITY: already-done pass Planning artifacts only PRD.en.md:7
REALITY: surface-check finding Forge operations unverified PRD.en.md:359
REALITY: binding-decisions pass Guided review selected docs/designs/focused-guided-review.md:19
REALITY: numbers finding Estimated 29 A and 28.5 B PRD.en.md:557
REALITY: deferred-asks pass No issue linked and P1 deferred PRD.en.md:116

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
                      + -> private sample and import history

Use one decision.ts for all sources and one canonicalizer in store.ts. UI supplies choices only. Keep the provider outside the decision module. Avoid per-answer Confluence reads. Bound history and payloads by §13 and §16. Record operation, latency, attempt state and trace without source text.

#### Test plan and failure registry

    Fixtures -> domain A01–08 -> UI A12 -> Forge A09–10, A13

| Owner / layer | Inject | Required evidence |
| --- | --- | --- |
| A · A01–04 | Baseline, alias collisions, URL, X2, repeated tokens, branded input, 2 valid, 50% target | Counts 1/5, 2/5, 4/5, 3/5. Invalid before collection, insufficient before signal. |
| A · A05–08 | All §26 cases plus conflict with missing approval, empty requirements, negative quotes and equivalent copy | First matching result, no false READY. Use lamp to exclude hardcoding. |
| B · A09 | Switch project, forge owner, revoke between preview and click | No data disclosure or write. Invalidate preview. |
| B · A10 | Concurrent profiles, stale review, crash before and after POST and on save | At most one issue, persistent hold on ambiguity. No blind retry. |
| B · A11 deferred | Provider limits, retries and billing | Require separate evidence before any future Live activation. |
| A · A12 | Keyboard at 360 px, old preview after alias change, changed question, blocked closure | Focus, no stale decisions, readable reason, valid incomparable labels. |
| B · A13 | Delete during final write, read after seven days, clean external install | No resurrection. Independent import and judge sample available. |

Active cases are unverified. Record build, environment, case, expected and actual result, elapsed time and sanitized receipt per §26. Block affected writes and preserve reservations on failure. Rehearse rollback before sharing.

REALITY: premise-table finding No installed app evidence PRD.en.md:7
REALITY: already-done pass Existing design and fixtures only PRD.en.md:819
REALITY: surface-check finding Verify permission and issue metadata on target site PRD.en.md:359
REALITY: binding-decisions pass One source at a time docs/designs/focused-guided-review.md:19
REALITY: numbers finding Workload estimated from backlog PRD.en.md:557
REALITY: deferred-asks pass No linked issue and P1 remains deferred PRD.en.md:116
REALITY: pr-count pass pr_count=1 default one PR per wave PRD.en.md:456


<!-- autoplan-accepted:eng -->
- Finalize attempts before evaluating signal. Reject empty requirements, duplicate or foreign IDs and blank page evidence when coverage is submitted. Bind server validation to current answers, facts, user choices, issue type and exact payload. Recheck permissions and approval before writing.
- Use shared product key across profiles and canonical URL (normalize host, default port and fragment, reject credentials and query parameters). Production scope combines real imports with future Live, isolates demo. Build claims and public source fields on server, restrict edits to validated summary and approved wording options. Reject injected content.
- Treat stranded PENDING like UNKNOWN. Keep shared reservation across TTL, crashes and run deletion. Authorized reconciliation links a confirmed issue or permits another reviewed attempt only after confirmed noncreation. A delayed empty search alone is inconclusive.
- Guard result writes against deletion. Coalesce status polls, stop on terminal or denied states, respect retry timing and bound reads per project.

- GD-02 · Before UI polish, run two workers against Forge storage. Demonstrate conditional reservation transitions under interruption, competing reconcilers, and deletion. Keep affected writes disabled if atomicity is unproven.
- GD-07 · Validate the original question against revised aliases before recounting. A newly leading question yields INVALID_INPUT without a provider call. Preserve the original snapshot. Denied access hides evidence and blocks writes. Missing facts yield VERIFY_FACT unless an established conflict takes priority. Malformed tables require correction.
- GD-10 · Bind each preview to its observed reservation state and generation. Invalidate on closure, replacement or expiry. Match a non-sensitive handoff reference to a verified Jira issue and its scope. Require a definitive rejection or proof of cancellation before dispatch with the original worker terminated before retry. An empty search, missing permission or lost response leaves the hold locked. Check delayed visibility, deletion and stale previews across the 30-day index expiry.
- GD-14 · Rehearse ten sessions across two projects with slow reads, 403, 429 and delayed events. Check bounded calls and no resurrected runs. Reserve billable retries and UTC quota tests for future GD-12.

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

Native review scores above predate the independent review. Neither review verifies integrations.

### Engineering recheck after gate 1

The shared reservation must cover recovery as well as creation. Six native findings, three high and three medium. Outside review remains deferred. Gate 2 approved uc2a and p1b, including the manual handoff policy.

- Require a conditional change from the current reservation generation before POST. Block stale workers. Once submission could have started, require confirmed noncreation and termination of the previous attempt before another generation. Exercise a paused worker, late success and competing reconcilers.
- Only a project administrator with current issue access may reconcile a hold. Check project, scope and permission again before linking, closing or releasing. Reveal only a generic hold to unauthorized viewers. Rehearse mismatched links and revoked access. Confirm closure against Jira, retain the closed index for at most 30 days, and require new evidence and review before reopening work. Test expiry independently from run deletion.
- Detect repeated source observation identifiers even with new row IDs. Equal text alone does not prove duplication. Exercise independent attempts with identical content and repeated imports of one observation.
- Bound polling across sessions per project. Measure downstream calls and latency in the ten-session rehearsal, back off on throttling and keep status separate from protected sources.
- For unsupported fields, reserve the same scope before releasing a manual brief. Hold until reconciled. Race two manual requests and one automatic request. Independent Jira submissions remain outside the app's control.
