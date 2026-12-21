# Viscover development prompts

Use this guide in Codex or Claude Code from the repository root. Start with **Kickoff**. Copy one line from the launch list into a fresh chat for each task. Each line loads the instructions below, so you do not have to paste the PRD. If a teammate lacks this file, share it at the same path together with the approved documents.

## Launch list

Run each row left to right when working solo. Two builders can run the A and B columns simultaneously in separate checkouts. Integrate and verify both results before moving to the next row. The GD numbers are backlog IDs, so the release order deliberately puts GD-20 before GD-19.

| Phase | Builder A · product and UI | Builder B · platform |
| --- | --- | --- |
| 0 · Together | `Follow docs/plans/development-prompts.md, common instructions and Kickoff only. Ask me for missing inputs.` | Join the same kickoff |
| 1 · Foundations | `Follow docs/plans/development-prompts.md, common instructions and GD-01 only.` | `Follow docs/plans/development-prompts.md, common instructions and GD-02 only.` |
| 2 · Inputs and storage | `Follow docs/plans/development-prompts.md, common instructions and GD-03 only.` | `Follow docs/plans/development-prompts.md, common instructions and GD-04 only.` |
| 3 · Evidence | `Follow docs/plans/development-prompts.md, common instructions and GD-05 only.` | `Follow docs/plans/development-prompts.md, common instructions and GD-06 only.` |
| 4 · Decisions | `Follow docs/plans/development-prompts.md, common instructions and GD-07 only.` | `Follow docs/plans/development-prompts.md, common instructions and GD-08 only.` |
| 5 · Jira handoff | `Follow docs/plans/development-prompts.md, common instructions and GD-09 only.` | `Follow docs/plans/development-prompts.md, common instructions and GD-10 only.` |
| 6 · History | `Follow docs/plans/development-prompts.md, common instructions and GD-11 only.` | Prepare GD-14 test inputs |
| 7 · Freeze | `Follow docs/plans/development-prompts.md, common instructions and GD-13 only.` | `Follow docs/plans/development-prompts.md, common instructions and GD-14 only.` |
| 8 · Validation | `Follow docs/plans/development-prompts.md, common instructions and GD-15 only.` | Recheck fixes against the same candidate |
| 9 · Release candidate | Review the candidate with B | `Follow docs/plans/development-prompts.md, common instructions and GD-16 only. Prepare first and ask before deployment or sharing.` |
| 10 · Rehearsal | `Follow docs/plans/development-prompts.md, common instructions and GD-17 only.` | `Follow docs/plans/development-prompts.md, common instructions and GD-18 only.` |
| 11 · Independent check | Resolve evidence gaps | `Follow docs/plans/development-prompts.md, common instructions and GD-20 only.` |
| 12 · Submission | `Follow docs/plans/development-prompts.md, common instructions and GD-19 only. Stop before submission for my decision.` | Monitor access |

## Common instructions

Use **Viscover** as the product name in Forge, Jira navigation, UI text, examples and submission materials. Keep existing repository paths and GD task IDs stable.

1. Read AGENTS.md, [PRD.en.md](../../PRD.en.md) §§01–04, the requested §23 task including prerequisites and done criteria, its referenced sections, and applicable §§24–28. Read the [approved plan](geo-discovery-p0.md) execution section, [amendments A–E](../reviews/autoplan-reconciliation.md), [design](../designs/focused-guided-review.md) and [TODOs](../../TODOS.md). Follow the synchronized PRD and amended plan. The [original review](../reviews/fable-5-2-external-review.md) and older sketches are background. Preserve rejected suggestions as history. Use relevant installed gstack skills where available.
2. Inspect branch, working tree, implementation, teammate handoff and test evidence. Identify missing prerequisites before editing. Ask me concise questions with numbered options and a recommendation whenever input is needed. Wait for my answer on dependent work. Never infer approval from silence. Continue independent safe work. Preserve existing changes and avoid simultaneous edits to shared files.
3. For development tasks, implement the requested slice, starting with failing tests where possible. Use the agreed versioned contract and established project commands. Keep Sample explicitly simulated and Import independent of sample data. Defer GD-12, provider-only A11 and P1. No provider calls, credentials, queue, billing or provider egress. Keep data server-authorized and redact logs. Never ask for tokens in chat.
4. Work locally unless explicitly authorized. Ask before provisioning, changing access, deploying, installing, writing real test data, deleting remote data, sharing, publishing, committing, pushing, merging or submitting. Specify target, effect and cleanup. Prior planning approval grants none of these actions. A missing live check stays unverified.
5. Run relevant checks plus existing regressions. Review the diff. Report pass, fail, blocked, unverified or deferred per case. Separate fixtures, mocks, browser observations and live Forge evidence. Do not mark a task done from a simulation when live proof is required. Keep the original review intact. If approved requirements change, synchronize affected PRD, plan, mirrors, guide and TODOs together.
6. End with the handoff below and stop. Do not start the next prompt automatically.

### Handoff to paste into the next chat

```text
Task / owner / branch / commit or uncommitted changes / environment
Files changed and shared contract version
Checks run with commands, acceptance IDs, actual results and sanitized evidence paths
Live checks outstanding, blockers, decisions needed and owner
Remaining hours, next eligible task and exact launch prompt
```

### Checkpoint prompt

Run after each row with both handoffs. Use the same prompt to resume after interruptions.

```text
Read docs/plans/development-prompts.md and apply its common instructions. Audit the latest completed phase against the integrated checkout and handoffs below. Identify missing teammate changes, conflicting contracts, failed tests and unverified live claims. Run safe local checks. Give a GO, CONDITIONAL GO or BLOCKED verdict separately for the next work and release. List exactly what can proceed, the smallest fix for each blocker, and the next launch prompts. Ask me for any missing decisions. Do not modify files or deploy.
Handoffs: [paste both, or your solo handoff]
```

## Kickoff

Perform a read-only readiness check. Verify the approved amendments from 30bde40 or equivalent are present. Check Node, npm, Forge authentication without printing identity details, repo state and existing app files. Confirm the intended Jira and Confluence development site, contributor access, a separate clean site and admin/member accounts. Do not provision anything. Ask me for unresolved choices including solo versus pair, role assignments, actual hours and deadlines. Estimate remaining work per owner including retained safeguards. Record any shortfall. Agree file boundaries, branch integration process and the point at which both builders adopt the same contract. Return a short working agreement and first two prompts. No app code.

Use the plan's December 2026 WIB checkpoints. Review risk Dec 20 at 16:00 and demo at 18:00. Show independent import, READY, stale evidence blocking and duplicate prevention. If blocked or over four hours behind, label the limited internal demo honestly. Freeze by Dec 21 at 12:30 or earlier to protect validation time. Target submission Dec 22 at 18:00. If dates have passed, ask for the current milestone before scheduling. Never infer spare time from the old estimates.

## GD-01

Own src/shared/contracts.ts, domain fixtures, mock bridge and pure parser fixtures. Define the versioned §24 operations, inputs, results, capability flags, safe errors, expected revisions, stable attempt and requirement IDs, partial review states, consent, manual export and reconciliation. Derive identity on the server. Map all nine §08 outcomes to English UI states. Turn §25 samples and all 29 §26 rows plus CE-1–8 into named test inputs with explicit expectations. Distinguish reference expectations from executed app tests. Demonstrate A01 offline. Document a reproducible fixture command and failure output with B, who owns root tooling. Get agreement from both builders on the contract before GD-03/04.

## GD-02

Own root tooling, lockfile, manifest, React Custom UI shell, TypeScript Forge resolver and integration harness. Reuse existing setup. Make Jira required and Confluence optional. Coordinate the bridge with A. Document locked install, local test commands and cold timing. Prepare the smallest Jira project page. Request scoped development authorization before live operations. Verify both builders can open it, trusted project context, ordinary-user Confluence reads, Jira permissions, paginated creation metadata and latency. Test exclusive first creation and actual conditional entity transactions with two workers, competing reconciliation, interruption and deletion. Record supported key layout and transitions. Keep affected handoffs disabled and re-estimate if atomicity is unproven. Never substitute read-then-overwrite. Report separate live and local results before UI polish.

## GD-03

Build New check, Products and the two-input start per §§05–06 and 11. Support editable Runner X, Desk Eight, a blank profile, independent JSON batch and card imports. Provide copyable templates, a valid batch-only example and an invalid full fixture. Validate size, required conditions, aliases, IDs and question neutrality. Normalize HTTPS page URLs per amendment B, reject credentials and query delimiters and preserve meaningful paths. Changing the question clears incompatible evidence. Prove a fresh unseen batch works and malformed, mixed or partial input has specific recovery. Run A03, A08 and A12.

## GD-04

Implement §13 private run storage, scoped product identity, versioned snapshots, revision checks, ownership, status and paginated history. Derive installation, project and user from trusted context. Enforce seven-day access expiry on reads and persistent cleanup until deletion is proven. Keep shared reservations separate from private records. Test forged IDs, stale revisions, pagination, cross-user, project and installation isolation, revocation, expiry and cleanup failures. Verify A09 and A13 without exposing private evidence.

## GD-05

Implement the §07 counter and inspectable evidence view. Normalize and bound tokens per amendment C. Preserve Markdown labels, exclude destinations and domains, separate model, literal brand and competitors, count each entity once per answer regardless of sentiment. Show exact contexts, original answers, exclusions and citations. Reject alias collisions and repeated observation IDs. Warn on ambiguous aliases and duplicate text, requiring independent-attempt confirmation. Revalidate the question on alias changes and derive a child analysis with empty review and original expiry. Prove editing an answer changes counts, Answer 3 remains a target mention, and CE-3 through CE-8 behave as specified. Run A01–04.

## GD-06

Connect one Confluence page as the viewer. Accept a numeric ID or extract it from a trusted same-site URL. Parse storage format without executing content or resolving external entities. Validate the exact §25 heading and seven columns using A's fixtures. Test nested text, entities, status macros, multiple tables, dates and noncurrent versions. Match product, market and topic, PUBLIC_OK and inclusive UTC validity. Return version, expiry and precise corrective errors. Distinguish competing active statements from inactive drafts. Hide cached evidence on access loss. Demonstrate live and fixture outcomes separately for A05, A07, A09 and CE-1.

## GD-07

Build Compare answers → Check fit → Review page using the approved design. Keep one primary source visible with details on demand. Require two distinct relevant positive alternative selections, even for the same competitor. Allow insufficient and unsure. Confirm nonempty buyer requirements and a reason per stable ID. Reject repeated or foreign IDs. Support early saves and early NOT_FIT. For coverage require pasted text, capture time and a reason for overriding matched wording. Accept equivalent meaning. Recompute all nine outcomes server-side in §08 and amendment C order. Hold counts constant and vary evidence to demonstrate different decisions. Run A01–08, the 29 reference rows and CE-1–8. Block every non-READY handoff.

## GD-08

Implement a read-only Jira capability check and server-built ADF preview. Use trusted project context, current browse/create access, paginated issue types and required fields. Test custom types, missing permissions, inaccessible evidence, unsupported fields and slow responses. Expose allowed fields only. Explain the manual path without releasing an actionable export. Preview must neither lock nor create. Verify A09–10 and agree the preview payload with A.

## GD-09

Build the READY brief preview and explicit confirmation flow. Permit a validated summary and fixed wording templates with the exact approved statement and verbatim fallback. Keep facts, placement, counts, versions and criteria server-controlled. Explain audience and obtain consent. Invalidate confirmation on every edit. Show the shared hold warning before manual export. Handle pending, unknown, stale and success states with accessible issue links only when authorized. Prove preview alone makes no write. Run A01 and A10 with test doubles, then repeat with GD-10 integrated.

## GD-10

Implement §§09 and 14 plus amendment D exactly. Require GD-02 atomicity evidence before enabling handoff. Share one scoped reservation across automatic and manual paths, with demo isolation and no active TTL. Bind generation, permissions, source and exact payload. Revalidate immediately before dispatch. Permit one POST per generation with an opaque reference. Keep manual export pending. Preserve UNKNOWN on ambiguous results, crashes or stranded workers. Neither elapsed time nor empty search proves failure. Require conclusive evidence and worker termination before retry. Restrict reconciliation to authorized project admins with verified scope, reference and access. Test stale approvals, concurrent double clicks, manual races, hidden issues and two reconcilers. With authorization prove exactly one visible issue. Run A05 and A09–10.

## GD-11

Build scoped paginated History, previous versus new text, page verification, comparable reruns and deletion. Preserve immutable original evidence. Show COVERED on equivalent updated wording. Flag incompatible sources and separate visibility from page changes. Page updated cannot close Jira. Require authorized linked completion and fresh review for another generation. Invalidate stale previews across closure, deletion, expiry and recreation. Retain closed links at most 30 days. Verify A07, A12 and A13 including failed cleanup.

## GD-13

Audit the full journey at 360 px and desktop, using keyboard only as well as pointer. Fix focus order and restoration, accessible controls, progress announcements, partial imports, denied access, retries, loading and uncertain writes. Verify New check, History and Products. Every failure must show a safe next step without duplicate creation. Record actual browser evidence for A12 and identify any untested assistive technology.

## GD-14

Run the integrated failure and security suite for amendment E. Cover all 29 cases, CE-1–8, parser fixtures, unsafe or oversized input, throttling, revocation, stale workers, manual/automatic races, delayed visibility, hidden issues, two reconcilers, expiry and deletion. Exercise ten sessions across two projects with authorization. Record A01–10 and A12–13 by environment, mark provider-only A11 deferred. Identify the candidate commit and freeze scope. Return release blockers with owners. Re-run affected cases after fixes.

## GD-15

Prepare and facilitate the §17 two-person, six-decision comparison. Reverse task order, track setup and fact preparation separately, time installed preview against three minutes and time a blocked case. Record errors, help, acceptance and rework with actual sample size. Ask for participants or observations when missing. Never simulate user results. Report findings and outstanding blockers to B.

## GD-16

Prepare a production checklist, reviewed commit, environments, scopes, rollback and access plan. Verify GD-13/14 and unresolved blockers. Ask separately for production deployment and external sharing authorization before each action. After approval verify the installed candidate, Jira-only sample, connected Confluence and independent import. Record version and protected location of the installation link. Leave independent clean-site verification to GD-18. No submission.

## GD-17

After GD-15/16, draft the English judge guide, shot list, narration and Devpost copy from §§20–21 and 27–28 using verified behavior only. Aim for 4:15 and stay under five minutes. Show fictional data, labeled simulation, independent import, a blocked decision, a real Jira handoff and recheck. Remove Live claims. Check rights, trademarks, privacy and consent. Ask for missing footage or recording access. Verify actual runtime and ask before publishing. Report drafts and published evidence separately.

## GD-18

After GD-16, rehearse the guide with a clean second site, authorized admin and ordinary member using the production sharing link without team credentials. Time cold install separately. Exercise Jira-only sample, independent product import, connected approval revocation, one authorized issue, duplicate prevention, recheck and deletion. Record exact setup, version, role, timing and sanitized results for A08–10 and A12–13. Keep A11 deferred. Report any step requiring team intervention.

## GD-20

Independently verify GD-17 and GD-18 on the same frozen candidate. Check the install link from outside the team, ordinary access, public English video, guide, rights, consent, submission claims and mandatory test evidence. Verify the judging access plan through Feb 4, 2027 at 08:00 WIB. Return GO only with evidence for each requirement. Otherwise list blockers and owners. A GO does not authorize submission.

## GD-19

Confirm GD-17, GD-18 and GD-20 passed for the unchanged candidate. Verify English fields, representative, current deadline, consent, links and visibility. Present the exact submission for approval. Stop until the authorized representative explicitly approves the final submission. If submitted, save confirmation and time, freeze the submitted version and record who maintains access through judging. Never report success without confirmation.

## Deferred work

GD-12, provider-only A11 and P1 remain outside this sequence. Only use the following after a new scope decision.

```text
Review PRD §§04, 15–16, GD-12 and amendment E for a future provider phase. Ask which deferred features are approved for planning. Recheck current provider access, privacy, consent, outbound filtering, retention, costs, quotas, citations, async attempt admission and safe redelivery. Preserve working Sample and Import without keys. Propose tests and a separate approval gate before implementation or paid calls.
```
