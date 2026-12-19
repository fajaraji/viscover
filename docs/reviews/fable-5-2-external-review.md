# GEO Discovery — Independent External Technical & Product Review

- **Reviewer role:** Independent Principal Software Engineer, Product Architect, and Critical Technical Reviewer
- **Repository:** `https://github.com/fajaraji/geo-discovery`
- **Branch:** `main` (verified clean working tree; `git pull --ff-only origin main` reported `Already up to date`)
- **Actual commit reviewed:** `52a4779de49a654b32bde4500f6e3ba077d34639` (`52a4779`)
- **Review date/time:** Saturday, 19 December 2026 (~20:00 WIB / UTC+7)
- **Competition target:** Atlassian Codegeist 2026 — *Apps for Business Teams* (official deadline: Tue 22 Dec 2026 12:00 PST = Wed 23 Dec 2026 03:00 WIB; internal target: Tue 22 Dec 2026 18:00 WIB)
- **Documents reviewed (completely, in order):**
  1. `AGENTS.md`
  2. `PRD.en.md`
  3. `docs/designs/focused-guided-review.md`
  4. `docs/designs/User-main-sketch-20261218-001624.html` and `docs/designs/User-main-sketch-20261218-001624.png`
  5. `docs/plans/geo-discovery-p0.md`
  6. `TODOS.md`
  - **Competition primary sources also inspected:** `hackathon overview.pdf`, `hackathon complete rules.pdf`, `hackathon resources.pdf`
- **Evidence boundary:** Zero application code, Forge manifest, package lockfile, automated tests, or verified Forge/Confluence/Jira/OpenAI runtime integrations exist at commit `52a4779`. All local test results cited in `PRD.en.md` §26 are unexecuted against any codebase in this repository and remain simulated/offline claims.

---

## 1. Executive summary

- **Overall verdict:** **CONDITIONAL GO** for implementation (only after immediately adopting the scope reductions, contract reconciliation, and Forge Day-0 spike below). **NOT READY FOR RELEASE.**
- **Top five risks:**
  1. **Severe schedule-to-scope deficit (~2.5x–3x overcommitted):** At 19 Dec ~20:00 WIB, **0% of the application is built**, while only **~30–42 focused builder-hours** remain before the 22 Dec 18:00 WIB internal freeze. The original backlog estimated 57.5 hours across 6 days (starting 17 Dec), and the Gate 1/2 engineering reviews added an unpriced ~30–50 hours of enterprise distributed-systems mechanics (multi-generation conditional reservations, admin-only reconciliation, manual handoff locking, 10-session cross-project midnight-UTC load testing) without cutting anything.
  2. **Storage architecture mismatch (Standard Forge KVS cannot implement the approved conditional state machine):** The PRD specifies flat `@forge/kvs` with `keyPolicy: 'FAIL_IF_EXISTS'`, but the approved engineering amendments require generation-checked conditional transitions, atomic quota admission, and deletion-guarded conditional writes. Official Forge docs confirm standard KVS only supports `OVERRIDE` / `FAIL_IF_EXISTS` (and `kvs.transact()` on standard KVS has no `.check()` / attribute filters); attribute-based conditional writes require **Forge Custom Entity Store** (`app.storage.entities` in `manifest.yml`), which is nowhere in the plan. Furthermore, Forge KVS TTL sweeps asynchronously (up to 48 hours), and unswept expired keys still block `FAIL_IF_EXISTS`.
  3. **Impossible distributed-systems requirement in Jira write recovery:** Gate 2 mandates *"confirmed noncreation and termination of the previous attempt before another generation"* against `POST /rest/api/3/issue`. Jira Cloud has no idempotency key on issue creation, JQL search is eventually consistent, and Forge exposes no API to inspect or kill a running resolver function. Implementing this literally either deadlocks `UNKNOWN` holds forever or burns days chasing an impossible guarantee.
  4. **Cross-document contract contradictions that will fracture Builder A and Builder B integration:** The PRD, guided design, HTML wireframe, and implementation plan contradict each other on URL query parameters (forbidden vs preserved), brief editing (freeform FAQ revision vs undefined "approved wording options"), §08 `CONFLICT` vs `VERIFY_FACT` precedence, rejecting blank page evidence during early `NOT_FIT`/`REVIEW` exits, phantom `requirementId` schemas, and missing resolver operations (`reconcileHandoff`, capability checks).
  5. **Unverified cross-product Forge + Confluence installation & parsing friction on judge environments:** Cross-product apps (`jira: required: true`, `confluence: required: false` with `read:page:confluence`) require explicit multi-product approval via sharing links, `app.compatibility` is immutable once installed, `permissions.external.fetch.backend` in PRD §15 uses invalid `https://` URL syntax instead of a bare domain (`api.openai.com`), standard resolvers have a hard **25-second** timeout (not 55s), and Confluence storage XHTML emits `<time datetime="..."/>` date macros and `<p>`/`&nbsp;` markup that break naive table parsing.
- **Most important recommendation:** **Immediately execute the pre-approved fallback to defer Live API mode (`GD-12`) now, strip the Gate 1/2 enterprise over-engineering (manual handoff locking, admin-only reconciliation, multi-generation CAS, 10-session load rehearsal), freeze one unified `src/shared/contracts.ts`, and execute Scenario 2 (Reduced, Competition-Ready Scope: ~35–40 builder-hours) starting tonight with a 2-hour Forge + Confluence + Jira spike.**
- **Implementation readiness:** **Conditional — blocked on ~90 minutes of contract alignment and scope reset**, not on further design ideation. The product problem, 3-step guided review UX, deterministic mention/decision architecture, and fictional datasets (`Runner X` and `Desk Eight`) are unusually sharp and ready to code once the contradictions and over-scoped concurrency rules are pruned.
- **Competition readiness:** **Not ready (0% built), but still winnable if scope is disciplined tonight.** The core concept aligns directly with Codegeist 2026's theme (*"Build with context. Ship with confidence"*) and the *Apps for Business Teams* track. However, every hour spent on OpenAI async plumbing or distributed locking instead of a rock-solid Jira + Confluence + Import + Clean-Install build actively increases the probability of missing submission or shipping a broken install link.

---

## 2. Review scorecard

| Dimension | Score (1–10) | Evidence & Rationale |
| --- | :---: | --- |
| **Product value** | **7** | Solves a real governance gap (verifying publishable specs before assigning website copy edits) well-suited to Jira + Confluence teams. Loses points for zero customer validation (`PRD.en.md` L91) and high operational friction of maintaining a strict 7-column Confluence fact table. |
| **Differentiation** | **6** | Stronger workflow wedge than pure GEO trackers (SkuWatch, Elmo) because it blocks unsupported/duplicate copy work using Confluence truth. Weak long-term technical moat (Peec AI Actions already generates briefs; deterministic regex matching is easy to replicate). |
| **Scope feasibility** | **3** | **Weakest dimension.** Zero code at 19 Dec 20:00 WIB with ~30–42 builder-hours remaining vs 57.5h original estimate and ~85–110h true post-review scope. Unexecutable as written without immediate cuts. |
| **Architecture** | **6** | Clean separation of pure TypeScript domain logic, Custom UI, Forge resolvers, and KVS (`PRD.en.md` §12, §24). Severely degraded by Gate 1/2 adding Custom-Entity-grade CAS transactions, worker termination proofs, and cross-session polling bounds onto flat KVS without changing the architecture. |
| **Forge compatibility** | **5** | Core primitives (`jira:projectPage`, `nodejs24.x`, `asUser()`, `read:page:confluence`, `createmeta` v3, `@forge/events` v2) are sound, but plan contains verified errors/mismatches: invalid `https://api.openai.com` egress syntax, standard KVS lacking conditional `.check()`, KVS TTL 48h ghost-key blocking on `FAIL_IF_EXISTS`, 25s resolver timeout pressure on chained `createIssue` calls, and untested cross-product sharing-link UX. |
| **Business logic** | **6** | Clear 9-state deterministic hierarchy (`§08`) and strong separation of brand vs model vs competitor counts (`§07`). Contains concrete bugs: `CONFLICT` fires ahead of `VERIFY_FACT` for expired/wrong-market facts; rejecting blank page text breaks early `NOT_FIT`/`REVIEW` exits; undefined negative-mention flagging; untracked competitors trigger misleading `NO_SIGNAL`; URL/markdown stripping and alias collisions need exact rules. |
| **Security & privacy** | **8** | Strongest architectural area. Keeping private Confluence content and pasted text out of OpenAI, trusting only server `req.context`, using `asUser()`, never storing Confluence bodies, avoiding `dangerouslySetInnerHTML`, and rejecting full fixtures at import are disciplined choices. Minor gaps: `store: false` 30-day abuse-log disclosure, strict `https:` citation validation, porous PII regex, and public install-link OpenAI billing exposure if Live were enabled. |
| **Data integrity** | **5** | Good conceptual intent (version hashing, read-only history, `reviewHash`/`previewHash`), undermined by impossible distributed-write claims ("confirm noncreation & worker termination"), KVS TTL + `FAIL_IF_EXISTS` conflict, mutable alias-recompute ambiguity on old runs, and phantom `requirementId` fields. |
| **User experience** | **7** | The 3-step guided review (`focused-guided-review.md`) is clean, focused, and strong for a 4-minute demo. Gaps: Step 3 hides the approved fact right when users compare page copy against it; HTML wireframe omits `Products` nav, Step 1 `Insufficient`/`Unsure` options, Step 3 paste/capture-date/reason UI, and uses an inaccessible CSS radio-hack; empty-state onboarding for judges needs 1-click sample/Confluence helpers. |
| **Developer experience** | **4** | Planning documents are thorough, but there is no runnable checkout, `package.json`, `manifest.yml`, `README`, or shared TypeScript contract file. Contradictions across 4 docs and duplicated `autoplan-accepted` blocks create high onboarding and integration friction for two builders. |
| **Testing strategy** | **5** | Acceptance matrix `A01–A13` and 29 reference cases (`§26`) give an unusually structured baseline. Weaknesses: zero tests exist in code; critical Confluence XHTML, precedence, security, and markdown-URL edge cases are missing; Gate 2 mandates impractical 10-session midnight-UTC load tests that distract from essential clean-install tests. |
| **Hackathon readiness** | **4** | Concept, fictional demo data (`Runner X`, `Desk Eight`), and judge guide align tightly with Codegeist 2026 rules and criteria. Readiness is severely penalized by zero implemented code with <70 hours to the internal freeze and an unverified cross-product installation link. |

---

## 3. Cross-document inconsistencies

Before a single line of code is written, the following contradictions across the governing documents must be resolved:

| # | Topic | `PRD.en.md` | `focused-guided-review.md` / Wireframe | `docs/plans/geo-discovery-p0.md` | Impact if unresolved |
| --- | --- | --- | --- | --- | --- |
| **I-01** | **Public URL query parameters** | §05 (L150): *"HTTPS URL **without parameters** or credentials."* | No rule stated. | L82, L227: *"canonical URL (normalize host, default port and fragment, **preserve meaningful variant parameters**)."* | Builder A rejects URLs with `?variant=wide` while Builder B builds a parameter-preserving canonicalizer. |
| **I-02** | **Brief editing freedom** | §09 (L244), §24 (L779), §28 (L1176): User edits proposed wording / FAQ freely in preview (`proposedWording`). | L27: *"editable brief with proposed wording, placement, evidence and audience."* | L49, L82, L117, L227, L246: *"restrict edits to validated summary and **approved wording options only**."* | "Approved wording options" do not exist in the Confluence schema (§25); breaks §28 video script (*"revise the FAQ"*). |
| **I-03** | **Early exit vs blank page text** | §08 (L215): `NOT_FIT` (rule 6) precedes `REVIEW` (rule 7 — unreviewed page text), allowing early exit at Step 2. | L19–22: Step 1 `Too few relevant answers`/`Unsure` -> `REVIEW`; Step 2 `Does not fit` -> `NOT_FIT`. | L81, L226: *"Reject empty requirements, duplicate or foreign IDs and **blank page evidence**."* | Unconditionally rejecting blank page text blocks saving a Step 1 `REVIEW` or Step 2 `NOT_FIT` verdict. |
| **I-04** | **Structured requirement IDs** | §06, §13 (L338), §25 (L923): Single free-text `question`; review stores `fit` + `fitReason` string. | Wireframe L42 hardcodes 4 Runner X criteria in prose; single `textarea` for fit reason. | L77, L185: *"Store reasons by **stable requirement ID** plus page verdict."* L81: *"Reject empty requirements."* | Phantom schema — no entity defines requirement IDs; UI and resolver contracts will diverge. |
| **I-05** | **Manual Jira handoff behavior** | §14 (L368), §27 (L1155): If required fields are unsupported, show copyable brief for manual Jira creation; no lock mentioned. | Not specified. | L99, L265 (Gate 2): *"reserve the same scope before releasing a manual brief. Hold until reconciled."* | Locks scope indefinitely if a user inspects a manual brief without creating a Jira issue; missing resolver endpoint in §24. |
| **I-06** | **Reconciliation authority** | §14 (L368), §24 (L804): *"A **permitted user** must check Jira before linking a found issue or allowing another attempt."* | Not specified. | L96, L262 (Gate 2): *"Only a **project administrator** with current issue access may reconcile a hold."* | Ordinary testers with `CREATE_ISSUES` (per §27 Judge Guide L1115) cannot recover from `WRITE_UNKNOWN`. |
| **I-07** | **Wireframe vs Guided Design vs PRD §11 UI** | §11 (L284): Header has `New check · History · Products`. §07 (L185): "excluded" = failed/refused/truncated attempts. | Design L19: Step 1 needs `Too few relevant answers` & `Unsure`; Step 3 needs pasted text + conditional missing-term reason. Wireframe omits `Products`, omits Step 1 `Insufficient`/`Unsure`, omits Step 3 paste/date/reason inputs, and labels valid Answer 3 *"excluded"*. | L11 acknowledges wireframe misses Step 1 choices; does not fix `Products` nav, Answer 3 wording, or Step 3 paste/reference controls. | Builder A implements incomplete or confusing UI states if copying the wireframe literally. |
| **I-08** | **`CONFLICT` vs `VERIFY_FACT` when facts are invalid/missing** | §08 (L213–214): Rule 4 (`CONFLICT`: active facts conflict or site states opposite) before Rule 5 (`VERIFY_FACT`: wrong market, unapproved, expired, changed version). | L25: *"PRD.en.md §08 determines the outcome in its original order."* | L62: *"A05 routes missing facts to VERIFY_FACT."* L232: *"Missing facts yield VERIFY_FACT unless an established conflict takes priority."* | Wrong-market/DRAFT/expired fact + `Conflicting` page verdict falsely outputs `CONFLICT` instead of `VERIFY_FACT`. |
| **I-09** | **Resolver API surface** | §24 (L771–782): Lists 10 invoke operations; omits capability check, reconciliation, and manual reservation endpoints. | N/A | Requires capability check (GD-02), admin reconciliation (GD-10), manual reservation (Gate 2), and versioned review payloads (`reviewVersion`). | Contract gap between UI (`static/app`) and resolvers (`src/index.ts`). |
| **I-10** | **Duplicated plan blocks** | Clean single source. | Clean single source. | `docs/plans/geo-discovery-p0.md` repeats identical `<!-- autoplan-accepted:* -->` blocks twice (L60–92 and L109–236) and duplicates `REALITY: pr-count pass` (L132–134). | High risk of builders reading/editing stale duplicate clauses. |

---

## 4. Deep-dive review by domain (Objectives A–H)

### A. Product and competitive strategy

- **Does it solve a meaningful problem?** Yes, within a specific slice. Marketing teams increasingly experiment with GEO monitoring, yet knowing *"we only appeared in 1 of 5 ChatGPT answers"* is **not actionable** without verifying (1) whether the product actually fits the buyer's constraints, (2) whether the claim is approved for that country/market, and (3) whether the store page already says it. Closing the gap between *visibility observation* and *fact-checked editorial handoff* is a genuine operational pain point for multi-SKU / multi-market brands.
- **Is differentiation defensible?** **Moderately compelling for Codegeist, weak as a standalone startup moat today.** Pure visibility counting is already commoditized by SkuWatch, Elmo, Otterly, Profound, and Peec AI, and Peec AI Actions already converts findings into briefs (`PRD.en.md` §02, `focused-guided-review.md` L15). The defensible angle here is **Atlassian-native governance**: tying Jira editorial tasks directly to permission-checked, version-pinned Confluence facts and explicitly rewarding *not creating* bad or duplicate tickets. That is strong inside Jira/Confluence enterprises, but technically straightforward for incumbents to imitate unless paired with deeper Atlassian workflow integration post-hackathon.
- **Do verified editorial decisions add sufficient value beyond GEO monitoring tools?** Yes, **if** the cost of verification is lower than the cost of copywriter rework/legal retraction. A single wrong market claim (e.g., promising Wide fit in Indonesia when it only ships in Singapore) or duplicate copy ticket wastes real cross-functional hours. The team's honest framing—measuring *editorial decision accuracy* rather than claiming causal AI ranking lifts (`PRD.en.md` L69, L114)—is refreshingly credible and will resonate with experienced judges.
- **Does maintaining approved Confluence facts create excessive adoption friction?** **Yes — this is the single biggest post-hackathon adoption risk.** Expecting specification owners to maintain a rigid 7-column native Confluence table (`productKey | market | topic | status | validUntil | statement | terms`) with exact column names, UTC ISO dates, and comma-separated keyword arrays is unrealistic for most real-world marketing teams whose specs live in PIMs, Shopify, Notion, spreadsheets, or unstructured Confluence PRDs. For **Codegeist 2026**, this deterministic schema is the *right* engineering trade-off (zero hallucination, fast to build, verifiable by judges), **provided** the app supplies a 1-click "Copy Confluence table template" helper and clear row-level error diagnostics. Post-hackathon, the team must validate whether teams will maintain this table before investing in more AI providers.
- **Unsupported assumptions:**
  1. Zero prospective user interviews (`PRD.en.md` L91).
  2. Unvalidated willingness to manually copy-paste public webpage excerpts and capture dates for every check (rather than automatic URL fetch or browser clipper).
  3. Unvalidated belief that 3–5 AI answers provide enough signal to justify a 3-step human audit.
  4. Unvalidated assumption that product owners will actively keep `validUntil` dates and `PUBLIC_OK` statuses up to date.
- **Could a simpler solution deliver equivalent value?** For small teams, a Jira ticket template + a Confluence link + a spreadsheet delivers ~50–60% of the benefit with zero engineering. GEO Discovery justifies existing as a Forge app only by delivering **what manual templates cannot**: deterministic brand/model/rival counting with click-to-quote evidence, **live permission- and version-enforced Confluence gating at Jira handoff time** (stopping stale/unapproved claims automatically), duplicate-ticket protection across teammates, and before/after page verification.
- **Is the proposed demonstration compelling to judges?** **Yes — exceptionally compelling if executed cleanly on real Jira + Confluence.** Codegeist 2026's headline theme is **"Build with context. Ship with confidence."** (`hackathon overview.pdf`, p. 1). Showing the *same* 1/5 Runner X visibility count produce **three different, verifiable outcomes** (`READY` with Indonesian `PUBLIC_OK` -> real Jira issue; `VERIFY_FACT` when flipped to `DRAFT`/Singapore; `COVERED` once page text explains width) followed by an independent second product (`Desk Eight`) directly proves non-hardcoded engineering, real Atlassian context integration, and high-impact business judgment in under 5 minutes.

### B. Scope and delivery feasibility

- **Actual remaining capacity audit (as of Sat 19 Dec 2026, ~20:00 WIB):**
  - **Official hard deadline:** Tue 22 Dec 2026 12:00 PST = **Wed 23 Dec 2026 03:00 WIB** (~79 wall-clock hours remaining).
  - **Internal submission target (`PRD.en.md` §21):** **Tue 22 Dec 2026 18:00 WIB** (~70 wall-clock hours remaining).
  - **Work completed so far:** **0 hours of implementation** (no `manifest.yml`, no `package.json`, no `src/`, no `static/`, no tests, no provisioned Forge site evidenced).
  - **Realistic focused builder capacity (using PRD §19's own 5–7 hrs/day/builder assumption):**
    - Sat 19 Dec (tonight): 2–3 hrs/builder (4–6 hrs combined)
    - Sun 20 Dec (full day): 6–8 hrs/builder (12–16 hrs combined)
    - Mon 21 Dec (full day): 6–8 hrs/builder (12–16 hrs combined)
    - Tue 22 Dec (morning–18:00 WIB): 4–5 hrs/builder (8–10 hrs combined)
    - **Total realistic combined capacity before internal freeze:** **36–48 builder-hours** (30–42 hours if Saturday night is unavailable or pace stays at 5–6 hrs/day).
- **Backlog effort audit (`GD-01` through `GD-20`):**
  - **Baseline PRD §23 estimate:** **57.5 builder-hours** (Builder A: 29.0h; Builder B: 28.5h) — already **9.5 to 27.5 hours over** realistic remaining capacity!
  - **Unpriced Gate 1 & Gate 2 engineering additions (`docs/plans/geo-discovery-p0.md` L81–99, L225–236, L257–265):**
    - Custom Entity Store migration + multi-generation conditional reservation transactions + stranded-PENDING recovery: **+8–12h**
    - Admin-only reconciliation UI + `ADMINISTER_PROJECTS` flow + mismatched-link/revoked-access testing: **+5–7h**
    - Manual-handoff scope reservation + manual-vs-auto race tests: **+3–5h**
    - Atomic Live quota admission + deletion-marker guarded writes + cross-project 10-session rehearsal across midnight UTC + bounded polling with jitter: **+10–14h**
    - Versioned review payload with `requirementId` decomposition + DX structured error catalog + cold-start CLI harness: **+4–6h**
    - **True effort of the approved plan as written:** **~88–102 builder-hours** — **2.0x to 2.8x larger than remaining capacity.**
- **Critical path & external risks:**
  - Critical path runs strictly through Builder B: `GD-02 (Forge + cross-product Confluence/Jira spike)` -> `GD-04 (KVS storage + authz)` -> `GD-06 (Confluence v2 XHTML parser)` -> `GD-08 (Jira createmeta + ADF)` -> `GD-10 (Safe Jira creation)` -> `GD-16 (Prod deploy + external Sharing link)` -> `GD-18 (Clean-site rehearsal on 2nd account)` -> `GD-17 (Video on RC)` -> `GD-20/19 (Final audit & Devpost submit)`.
  - **Biggest non-code time sinks underestimated in the plan:** Forge cross-product distribution/installation debugging on a second site, Confluence XHTML edge cases, Custom UI bundling/CSP quirks, and **recording/editing a crisp <5-minute English YouTube demo** (4 hours is tight if the app still has bugs on Monday!).
  - **Parallelization opportunity:** Freeze `src/shared/contracts.ts` in Hour 1 so Builder A works 100% unblocked against a local in-memory mock bridge for all of `GD-01`, `GD-03`, `GD-05`, `GD-07`, `GD-09`, `GD-11`, `GD-13` (and unit-tests all 29+ domain cases in Vitest), while Builder B builds the real Forge backend (`GD-02`, `GD-04`, `GD-06`, `GD-08`, `GD-10`).

#### Three Delivery Scenarios

| Attribute | Scenario 1: Full Planned P0 (As Approved Post-Gate 2) | Scenario 2: Reduced, Competition-Ready Scope (**RECOMMENDED**) | Scenario 3: Minimum Credible Demonstration (Emergency Fallback) |
| --- | --- | --- | --- |
| **Realistic Effort** | **88–102 builder-hours** (baseline 57.5h + ~30–44h Gate 1/2 additions) | **35–42 builder-hours** (Builder A: ~18–21h; Builder B: ~17–21h) | **22–26 builder-hours** (Builder A: ~11–13h; Builder B: ~11–13h) |
| **Feasibility by Tue 22 Dec 18:00 WIB** | **Unfeasible** without cutting testing/clean install or slipping past deadline. | **Feasible with discipline** (~15–20% buffer before hard Wed 03:00 WIB deadline). | **High confidence**, even if major Forge snags cost 8–10 hours. |
| **Dependencies** | Forge Custom Entity Store, Jira v3 + Confluence v2, `@forge/events` v2, OpenAI Responses API + billing key + 2nd clean Atlassian site + 2 test accounts. | Standard Forge KVS (`@forge/kvs`), Jira v3 (`mypermissions`, `createmeta`, `issue`), Confluence v2 (`pages/{id}`), 2nd clean Atlassian site + 2 test accounts. **No OpenAI key or async queue needed.** | Standard Forge KVS, Jira v3 (`mypermissions`, `issue` with simple default issue type), Confluence v2 (`pages/{id}`), 2nd clean site. |
| **Key Risks** | Guaranteed schedule blowout; Custom Entity schema mistakes; OpenAI quota/billing bugs; missed clean-install test or rushed video. | Cross-product Sharing link friction on judge site; Confluence XHTML formatting variance; Jira required custom fields on exotic judge projects. | Lower Technological Implementation score if recheck/history or custom-field handling feels thin; still beats a broken complex app. |
| **Capabilities Retained** | Everything in `PRD.en.md` P0 + OpenAI Live search + multi-generation CAS + admin reconciliation + manual lock + 10-session load test. | **All core hackathon value:** Jira Project Page Custom UI; Product setup + Sample + JSON/Card Import (dynamic new questions & products); full §07 mention counting + click-to-quote; full §08 9-state decision engine; 3-step guided review; **live `asUser()` Confluence v2 fact-table read with version/expiry/market/status checks**; editable brief preview (immutable verified fact); **safe Jira creation (`mypermissions`, `createmeta` check + copyable manual fallback, `FAIL_IF_EXISTS` duplicate guard, simple `UNKNOWN` recovery)**; History + `Review update` (`COVERED`) + comparable/incomparable `Run again` + Delete; 360px/keyboard a11y; clean external install + <5m video + English judge guide. | Product profiles + Sample + JSON Import; §07 mention counting; §08 9-state decision engine; 3-step guided review; live Confluence v2 fact-table read + version check; brief preview + safe single Jira creation (`FAIL_IF_EXISTS` duplicate guard) + simple copyable manual fallback; `Review update` -> `COVERED`; clean external install + <5m video + judge guide. |
| **Capabilities Sacrificed (Explicitly Disclosed)** | None (sacrifices reliability/shipping probability instead). | **Explicitly deferred (documented in release notes & Devpost):** Live OpenAI API (`GD-12`, async events, quota/cost controls); manual-brief reservation locking (`uc2a`); admin-only reconciliation (`p1b`); multi-generation CAS & 10-session midnight-UTC load rehearsal; `scheduledTrigger` cleanup (use KVS native `ttl` + 7-day read check); P1 Jira issue hints & Rovo. | All Scenario 2 deferrals **plus:** Card-by-card manual import UI (JSON upload/paste only); linked `Run again` comparison view (keep new standalone run + `Review update` only); `UNKNOWN` in-app link-back UI (manual Jira check instructions only); complex `createmeta` pagination (single first-page non-subtask type + manual brief fallback). |
| **Mandatory Requirements Preserved?** | Yes on paper; likely broken in reality. | **Yes — 100% of Codegeist mandatory rules and PRD §04/§19/§24 non-negotiables** (real Forge, real Jira + Confluence, dynamic non-hardcoded inputs, access controls, duplicate guard, clean install, <5m video, English guide). | **Yes — 100% of Codegeist mandatory rules**, with reduced breadth in history/recheck UX. |

### C. Architecture and Atlassian Forge feasibility

Independent verification against current official Atlassian Forge, Jira REST v3, and Confluence REST v2 documentation surfaced **five concrete architectural findings** (detailed with sources in Section 7):

1. **Standard KVS vs Custom Entity Store (`INCORRECT` assumption in Gate 1/2 plan):**
   - `@forge/kvs` `kvs.set(key, val, { keyPolicy: 'FAIL_IF_EXISTS' })` only checks key existence. Standard KVS `kvs.transact()` supports atomic batch `.set()`/`.delete()` (up to 25 ops, 4 MB payload), **NOT** attribute-level `.check()` or conditional CAS filters. Conditional checks (`FilterConditions.equalTo` on a `generation` or `deleted` attribute) require **Custom Entity Store** (`app.storage.entities` declared in `manifest.yml`, max 20 entities).
   - Furthermore, KVS `ttl` expiration sweeps **asynchronously within up to 48 hours**, and unswept expired keys **still fail `FAIL_IF_EXISTS`**. Never put a `ttl` on any key guarded by `FAIL_IF_EXISTS`!
2. **Manifest external fetch syntax (`INCORRECT` in PRD §15 L378):**
   - PRD §15 states `permissions.external.fetch.backend` should allow `https://api.openai.com`. Official Forge manifest docs require **domain names without protocol schemes** (`- 'api.openai.com'` or `- address: api.openai.com`); full `https://` URLs apply only to `remotes.baseUrl`. (Moot if Live is deferred—and removing external egress also simplifies security review and judge trust!)
3. **25-second synchronous resolver timeout (`REQUIRES EXPERIMENT` / Tight Latency Budget):**
   - Official Forge limits enforce a **25-second hard timeout** on standard UI resolvers (whereas async event consumers and scheduled triggers default to 55s and extend up to 900s via `timeoutSeconds`). `createIssue` chains `mypermissions` + Confluence page read + `createmeta` (potentially paginated!) + KVS reservation + `POST /rest/api/3/issue` + KVS finalization. Under cold start or Jira latency, this can approach 25s and trigger `WRITE_UNKNOWN`. Mitigation: cache/reuse `createmeta` from `previewBrief` (validate typeId is non-subtask once, do not re-paginate all issue types on `createIssue`), keep calls parallel where safe (`Promise.all([checkPermissions, fetchConfluencePage])`), and set explicit per-fetch timeouts (`AbortSignal.timeout(8000)`).
4. **Cross-product `app.compatibility` & Sharing link (`REQUIRES EXPERIMENT` on Day 0):**
   - Official Forge docs confirm `app.compatibility` (`jira: required: true`, `confluence: required: false`) with `read:page:confluence` allows calling `api.asUser().requestConfluence(route\`/wiki/api/v2/pages/${id}?body-format=storage\`)` from a Jira resolver **provided the app is installed on both Jira and Confluence on that site**.
   - **Critical trap:** `app.compatibility` is **immutable** once deployed with installations, and Sharing links in Developer Console require configuring target products carefully. If a judge installs only Jira, `requestConfluence` fails—so the app must gracefully catch 401/403/404/product-not-installed and keep Sample + Import counting working while displaying clear Confluence connection steps. **Must be tested on a second clean site before recording the demo.**
5. **KVS limits & indexing design (`VERIFIED`):**
   - Single KVS value cap is **240 KiB raw** (128 KiB Secret Store), key length cap **500 chars**, rate limits **1,000 RPS** and **4,000 reads/writes per minute** (in 10 KiB chunks). Keeping each `Attempt` (max 12,000 chars) in its own key and storing `Run` history via lexicographic prefix keys (`run:{projectId}:{accountId}:{invTs}:{runId}`) queried with `WhereConditions.beginsWith` avoids both the 240 KiB cap and concurrent array-index write races.
   - `req.context` in Forge backend resolvers (`accountId`, `cloudId`, `extension.project.id`) is platform-signed and trusted for authorization (unlike client-side `@forge/bridge` `getContext()`, which is untrusted).

### D. Business logic and data integrity

Auditing the §07 counting rules and §08 nine-step decision hierarchy revealed **eight concrete counterexamples** where the specification either produces a **false `READY`**, **falsely suppresses a valid editorial change**, or **breaks workflow integrity**:

| # | Scenario / Counterexample | What Current Spec Produces | Expected / Correct Outcome | Root Cause & Fix |
| --- | --- | --- | --- | --- |
| **CE-1** | **Expired or Wrong-Market Fact + Contradictory Page Copy:** Confluence has a `PUBLIC_OK` row for `RX42` in **Singapore (`SG`)** (or `validUntil: 2025-01-01`, or `DRAFT`). Indonesia store page says *"Standard width only"*. User marks page coverage = `CONFLICTING`. | **`CONFLICT`** (Rule 4 fires before Rule 5 `VERIFY_FACT`). | **`VERIFY_FACT`** — there is no valid, approved, unexpired fact for Indonesia to conflict against. | Split Rule 4: (a) **4a: Multiple conflicting *valid active* facts** (matching `productKey`, `market`, `topic`, `status === 'PUBLIC_OK'`, `validUntil >= todayUTC`) -> `CONFLICT`; (b) **5: Source validity check** (missing, wrong market, `DRAFT`/unapproved, expired, changed version, malformed table) -> `VERIFY_FACT`; (c) **5b: Page contradicts the *verified valid* fact** (`coverage === 'CONFLICTING'`) -> `CONFLICT`. |
| **CE-2** | **Early Exit on `NOT_FIT` Blocked by Blank Page Text:** Runner X costs IDR 1,150,000 (over IDR 1,000,000 budget). In Step 2, reviewer marks `fit = NO` (*"Price exceeds budget"*) and clicks Save without visiting Step 3 (no page excerpt pasted). | **Validation Error (`BAD_INPUT`)** per `geo-discovery-p0.md` L81 (*"Reject ... blank page evidence"*). | **`NOT_FIT`** (Rule 6 fires cleanly without requiring Step 3 page text). | Only require non-empty `publicText` & `capturedAt` when evaluating Step 3 (`coverage !== 'UNANSWERED'`), never when `relevanceStatus` or `fit === 'NO'` already resolves the decision! |
| **CE-3** | **False `READY` via Negative Competitor Warnings:** 5 answers: Answers 01 & 02 say *"Avoid Runner A — way too narrow for wide feet."* Answer 03 mentions Runner X. Answers 04 & 05 recommend Runner B. Reviewer skims and checks 01 + 04 as relevant. | **`READY`** (negative mentions are counted per §07; no deterministic negation detector exists despite L188 saying *"Flag negative or irrelevant answers"*). | **`REVIEW` / Warning** (or require explicit per-answer sentiment/relevance confirmation). | Do not pretend a plain-TS regex module detects sentiment. Remove the misleading claim of automatic negative-answer detection; instead, highlight matched terms in each miss quote and ask explicitly in Step 1: *"Select at least 2 answers that **positively recommend** an alternative fitting the buyer's question."* |
| **CE-4** | **False `READY` via Paraphrase/Whitespace-Tweaked Duplicate Imports:** User pastes the same ChatGPT answer 3 times with a trailing space or minor typo edit and distinct attempt IDs. | **`READY`** (only exact normalized text equality triggers confirmation per §07 L188). | **Duplicate warning / confirmation required** (or `INVALID_INPUT` until confirmed). | Normalize whitespace + punctuation + case before computing text hash (already closes whitespace/punctuation bypasses), and require an explicit batch attestation checkbox (*"These answers come from separate runs of the same question"*). Acknowledge honestly that paraphrased human fabrication cannot be caught deterministically. |
| **CE-5** | **Legitimate Editorial Gap Masked as `NO_SIGNAL` by Untracked Competitors:** Runner X appears in **0/5** answers. Answers 01–04 recommend Hoka/Brooks/ASICS/New Balance (real wide shoes the marketer did not list in `rivals`), and only Answer 05 mentions tracked `Runner A`. | **`NO_SIGNAL`** (Rule 3: `< 2 misses` because only 1 answer named a tracked rival), falsely telling the marketer there is no visibility signal. | **`NO_SIGNAL` with actionable comparator diagnostic** (*"Runner X appeared in 0/5 answers, but only 1 answer matched your tracked comparators. Review answers 01–04 and consider adding competitors you see there."*). | Keep deterministic miss threshold for P0 precision, but surface an explicit "0/N mentions — untracked competitors likely" diagnostic banner and 1-click "Edit comparators" shortcut when `targetCount === 0 && missCount < 2`. |
| **CE-6** | **Markdown Link / Bare Domain Counting Errors:** OpenAI web search or imported ChatGPT web text contains `[Runner X review](https://shop.example/runner-x)` or bare domain `runner-x.com/wide`. | Naive URL removal strips entire markdown link (under-counts Runner X -> false miss -> false `READY`) OR leaves bare domain `runner-x.com` (over-counts -> false `NO_SIGNAL`). | Anchor text `Runner X review` is preserved and counted; `(https://...)` URL and bare domains `runner-x.com/...` are stripped before tokenization. | Specify exact deterministic preprocessing order in `mentions.ts`: (1) replace `[label](url)` -> `label`; (2) strip `https?://\S+` and `www\.\S+` and bare `domain.tld(/\S*)?`; (3) NFKC + lowercase; (4) replace punctuation (including hyphens, apostrophes, slashes) with spaces; (5) collapse whitespace; (6) match exact bounded token sequences. |
| **CE-7** | **Short/Generic Alias False Positives & Brand-Inside-Model Overlap:** User sets alias `"One"` for `"Lamp One"` or Brand `"Runner"` + Model `"Runner X"`. Answer says *"One great option is..."* or *"Runner X is great"*. | `"One"` matches every English sentence containing *"one"*; `"Runner"` matches inside `"Runner X"` even when standalone brand wasn't named separately. | Reject overly generic/short aliases (`< 3` chars or common stopwords); document explicitly whether model-contained brand tokens count as brand mentions (and add unit test). | Enforce minimum alias length >= 3 non-space chars (allow 2-char only if alphanumeric code like `RX`? Better: >= 3 chars or warn), reject common English/Indonesian stopwords (`one`, `pro`, `max`, `wide`, `the`, `for`, `dan`, `yang`), and explicitly define brand counting: count brand if explicit brand name/alias appears anywhere in normalized text (consistent with Runner X where `Brand R Runner X` counts both `Brand R` and `Runner X`). |
| **CE-8** | **Alias Revision Mutating Historical Runs & Breaking Rerun Comparability:** User edits aliases on Product profile after a run completed; per `PRD.en.md` §06 L175 & `geo-discovery-p0.md` L232, app validates original question against new aliases (`INVALID_INPUT` if now leading) and recounts old answers. | If implemented by mutating the existing `Run` record, it violates PRD §10 L258 (*"Preserve the original result"*) and §11 L299 (*"Older versions are read-only"*), corrupting linked rerun comparisons. | Keep the original `Run` strictly immutable; create a **new derived `Run`** (`parentId: oldRunId`, `derivedFromAliasUpdate: true`) with the new `configHash` and empty `review`, linked to the original answers. | Never mutate completed `Run` or `Review` records in place. Any alias recomputation writes a new `Run` ID referencing the original run's copied/immutable answers. |

- **Additional §07/§08 precision notes:**
  - Define **"active Confluence fact row"** formally: matches `productKey` (case-insensitive trimmed), `market` (case-insensitive ISO-2), `topic` (case-insensitive trimmed), `status === 'PUBLIC_OK'`, and `validUntil >= todayUTC` (inclusive end of UTC date). Two rows with identical `(productKey, market, topic)` that are both `PUBLIC_OK` and unexpired with different normalized `statement` values trigger **Rule 4a `CONFLICT`**. One `PUBLIC_OK` unexpired row + one `DRAFT` row for the same key: decide explicitly whether a concurrent `DRAFT` row blocks (`VERIFY_FACT`) or is ignored while an active `PUBLIC_OK` exists—**recommendation: ignore `DRAFT` rows ONLY if an unambiguous single active `PUBLIC_OK` row exists, OR warn visually without blocking; if NO active `PUBLIC_OK` row exists, return `VERIFY_FACT`**. (State this explicitly in code and tests!)
  - **Semantic equivalence (`COVERED`):** Relying on human judgment (`Present / Missing / Conflicting / Unsure`) backed by keyword highlighting from `terms` + mandatory override reason when a matched term is marked `Missing` is **sound, honest, and deterministic**—much safer than an LLM semantic judge for P0.

### E. Jira write integrity and recovery

- **Distributed systems reality check:**
  - **Exactly-once issue creation is mathematically impossible** between Forge and Jira Cloud because:
    1. Jira `POST /rest/api/3/issue` has **no idempotency key** (verified).
    2. Network failures between Forge and Jira after Jira commits but before Forge receives HTTP 201 leave the true state ambiguous.
    3. Jira JQL search (`POST /rest/api/3/search/jql`) is **eventually consistent** (index lag of seconds after creation).
    4. Forge exposes **no worker liveness or termination API** (a resolver function has a hard 25-second execution ceiling, after which Forge terminates it—which is the *only* upper bound you actually have).
- **Assessment of Gate 1/2 safeguards:**
  - **What is achievable and valuable:**
    - Preventing concurrent double-clicks (same user or two users in the same project) from dispatching two `POST /rest/api/3/issue` requests simultaneously using `kvs.set(handoffKey, record, { keyPolicy: 'FAIL_IF_EXISTS' })` (WITHOUT TTL!).
    - Re-checking `BROWSE_PROJECTS` + `CREATE_ISSUES`, Confluence page version/approval, and `previewHash` immediately before the reservation and POST.
    - Embedding a deterministic non-sensitive handoff token (e.g., `GEO-HANDOFF:<12-char-scopeHash>`) in the Jira issue description so a human (or search) can unambiguously identify a previously created issue.
    - Detecting unsupported required Jira fields via `createmeta` BEFORE creating a reservation, and offering a clean copyable manual brief.
    - Marking ambiguous/timed-out writes `UNKNOWN` and stopping automatic retries.
  - **What is unachievable or counterproductive for P0:**
    - *"Confirm noncreation and termination of the previous attempt before another generation"* (`geo-discovery-p0.md` L95, L233, L261) — unprovable programmatically; use a simple **60-second wall-clock cooldown** (`now - pending.startedAt > 60_000`, strictly exceeding Forge's 25s resolver ceiling) instead!
    - Multi-generation CAS state machine on standard KVS — impossible without migrating to Custom Entity Store (`app.storage.entities`).
    - Reserving/locking scope before showing a manual brief (`uc2a`) — creates permanent self-inflicted deadlocks when users merely preview the manual brief.
    - Restricting reconciliation exclusively to `ADMINISTER_PROJECTS` (`p1b`) — locks out ordinary marketers and judge test accounts.
    - 30-day KVS TTL on `CLOSED` handoffs — breaks with `FAIL_IF_EXISTS` due to up to 48-hour asynchronous TTL deletion.
- **Recommended simplest reliable recovery strategy (achievable in ~3–4 hours on standard KVS):**
  1. Key: `handoff:{projectId}:{scopeHash}` (no TTL!). State enum: `PENDING` | `CREATED` | `UNKNOWN` | `CLOSED`.
  2. Before `POST /rest/api/3/issue`: re-verify permissions, Confluence version/row hash, and `previewHash`. Execute `kvs.set(handoffKey, { state: 'PENDING', startedAt, runId, reviewHash, createdBy: accountId, refToken }, { keyPolicy: 'FAIL_IF_EXISTS' })`.
  3. If key already exists:
     - `CREATED`: Verify user can read `issueKey` via `GET /rest/api/3/issue/{issueKey}` (`asUser()`). If readable, return `{ state: 'CREATED', issueKey }` (link to existing issue); if 403/404, show generic *"An active handoff already exists for this scope"*.
     - `PENDING` with `now - startedAt <= 60_000`: Return `HANDOFF_IN_PROGRESS` (*"Another submission is currently in progress. Wait a moment and refresh."*).
     - `PENDING` with `now - startedAt > 60_000` (stranded past 25s resolver limit) OR `UNKNOWN`: Treat identically as `WRITE_UNKNOWN`. Show the `refToken` and **Reconcile** actions.
     - `CLOSED`: Allow creating a new handoff ONLY if `reviewHash !== existing.reviewHash` (new evidence/review) and user confirms reopening; overwrite explicitly via `kvs.set` after deleting/replacing cleanly.
  4. On `POST /rest/api/3/issue`:
     - HTTP 201 → `kvs.set(handoffKey, { ...record, state: 'CREATED', issueId, issueKey })`.
     - Definite pre-creation rejection (HTTP 400/401/403/404) → `kvs.delete(handoffKey)` and return actionable error.
     - Timeout / network error / HTTP 5xx → `kvs.set(handoffKey, { ...record, state: 'UNKNOWN', failedAt })` and return `WRITE_UNKNOWN`.
  5. **Reconciliation (`reconcileHandoff`)** for any user with `BROWSE_PROJECTS` + `CREATE_ISSUES`:
     - **Option A — Link existing issue:** User pastes `issueKey` found in Jira (matching `refToken`). Server calls `GET /rest/api/3/issue/{issueKey}` (`asUser()`), verifies `issue.fields.project.id === context.extension.project.id`, updates handoff to `CREATED` with `issueId`/`issueKey`.
     - **Option B — Unlock for retry:** Allowed only after `now - startedAt > 60_000` (guaranteeing the previous 25s Forge resolver has died) AND user checks *"I checked Jira and confirmed no issue with ref `refToken` was created."* Server deletes `handoffKey` and logs sanitized audit event.

### F. AI provider integration, security and privacy

*(Audited thoroughly even though deferring Live mode `GD-12` is strongly recommended.)*

- **OpenAI Responses API + `web_search` verification:**
  - Endpoint `POST https://api.openai.com/v1/responses`, model `gpt-5.4-mini-2026-03-17` (`$0.75/1M` input, `$4.50/1M` output), tool `web_search` (`$10.00 / 1,000 calls` + search content tokens billed as input tokens), `user_location: { type: 'approximate', country }`, `tool_choice: 'required'`, `max_tool_calls: 2`, `max_output_tokens: 1500`, `store: false`, and `annotations` containing `url_citation` are all **VERIFIED** against official OpenAI documentation.
  - **Pricing & hidden multi-call risk:** Each attempt with `max_tool_calls: 2` can trigger 2 web search charges + large injected search-result input contexts. Across 3 attempts, a single Live run triggers up to 6 billed searches.
  - **3-attempt fragility:** Because §08 Rule 2 requires `>= 3 valid answers` and Live runs exactly `3` attempts with zero automatic retries, **a single timeout, refusal, or failed search out of 3 makes the entire Live run `NEED_MORE`** (wasting the other 2 paid calls). If Live is ever built post-hackathon, either run 4 attempts (tolerating 1 failure) or allow topping up 1 missing attempt within the same run.
  - **Duplicate billing on `@forge/events` retries:** Forge Async Events guarantee **at-least-once delivery** and auto-retry unhandled consumer failures with exponential backoff. To prevent double-billing OpenAI, the consumer must: (1) check run deletion tombstone + claim unique attempt key via `FAIL_IF_EXISTS` *before* calling OpenAI, and (2) **never throw / return `InvocationError` after dispatching the OpenAI HTTP request**—catch all post-dispatch errors and write a terminal `FAILED` attempt record so Forge does not replay a billable call.
  - **Retention & consent (`store: false`):** Official OpenAI docs confirm `store: false` stops Platform Logs persistence, **NOT** OpenAI's **up-to-30-day abuse-monitoring log retention** (only enterprise Zero Data Retention waives abuse logs). Consent UI must disclose this accurately.
  - **Secret & egress hygiene:** Store `OPENAI_API_KEY` via `forge variables set --encrypt` and redeploy afterward (VERIFIED). Manifest egress must use bare domain `api.openai.com` (NOT `https://api.openai.com`). Never expose your personal OpenAI key behind a public Codegeist installation link without a hard account spending cap + server-side daily cap (or better: keep Live disabled for Codegeist!).
- **Deterministic logic vs AI-dependent decisions (clear boundary):**
  - **100% deterministic in Forge TypeScript (`src/domain/`):** Input validation, leading-question rejection, URL stripping, NFKC tokenization, alias/entity mention counting, miss counting, Confluence table schema/expiry/market/conflict checks, §08 decision precedence, `reviewHash`/`previewHash` integrity, Jira field capability check, and server-side ADF assembly.
  - **AI-dependent (solely upstream evidence generation if Live is enabled):** The raw text and `url_citation` list returned by OpenAI `web_search` in Live mode. Importantly, **AI never decides fit, approval, coverage, or whether to write to Jira**, and **untrusted AI answers/imported text are never fed into another LLM in P0**—eliminating downstream prompt-injection hijacking!
  - **Residual injection surface to guard:** Stored XSS / unsafe link injection in React Custom UI via imported JSON, pasted excerpts, Confluence cell text, or `url_citation` URLs. Enforce plain-text rendering only (zero `dangerouslySetInnerHTML`), strict `https:` URL validation + `@forge/bridge` `router.open()`, and 512 KB upload limit.

### G. User experience and developer experience

- **3-step guided workflow review (`1. Compare answers` -> `2. Check product fit` -> `3. Review page`):**
  - **What works great:** Single-source focus lowers cognitive load for first-time users and judges; keeping question, model, market, and source mode pinned in the header anchors context; hiding the brief preview until `READY` avoids confirmation bias.
  - **Critical UX flaws to fix before building:**
    1. **Step 3 context blindness:** In Step 3 (`Review page`), the marketer must decide whether the pasted public page text covers the **approved Confluence fact**—yet Step 3 hides that fact! Pin a compact 1-line read-only *"Approved fact being checked"* card above the pasted page text.
    2. **Incomplete wireframe controls:** Add the missing `Products` header tab (`PRD.en.md` §11), explicit Step 1 `Too few relevant answers` and `Unsure` options (`focused-guided-review.md` L19), rename *"See why answer 3 was excluded"* to *"See answer 3 (already mentions Runner X)"*, and add the actual Step 3 pasted-text `<textarea>`, capture-date input, highlighted matched `terms`, and conditional reason input when a matched term is marked `Missing`.
    3. **Short-circuit upstream blockers clearly:** If a run yields `INVALID_INPUT`, `NEED_MORE`, or `NO_SIGNAL`, stop immediately with a clear explanation card—don't make users step through 1->2->3. Likewise, if Confluence returns `VERIFY_FACT` (expired/DRAFT/wrong market/missing) or `CONFLICT` (two active rows), show the blocking banner prominently in Step 2 with the exact row reason and owner action.
    4. **Judge zero-friction onboarding:** On empty state, put **"Try sample (Runner X — no setup needed)"** front and center. In Product setup, accept either a **full Confluence page URL** or **numeric page ID** (auto-extracting the ID). Add a **"Copy Confluence table template"** button and a **"Load Desk Eight sample batch JSON"** helper inside Import so judges can reproduce Test C and Test D in seconds without fighting JSON syntax or typos.
    5. **Accessibility & 360px layout:** Replace the wireframe's hidden CSS `<input type="radio">` tab hack with semantic React `<button role="tab" aria-selected=...>` stepper controls, `aria-live="polite"` decision announcements, keyboard focus management on step transitions/errors, `>= 4.5:1` contrast (using Atlassian Design tokens / clean CSS), and vertical stacking at 360px.
    6. **Celebrate non-issue outcomes:** Style `COVERED`, `NOT_FIT`, and `NO_SIGNAL` as clear, resolved business outcomes (e.g., *"No editorial work needed — claim already covered"* + `Close check`), not red error banners.
- **Developer experience gaps:**
  - Create a crisp `README.md` with exact Node/Forge CLI versions, `npm ci`, `npm test` (running all 29+ §26 domain cases in <2s with case ID + expected/actual on stderr), `npm run build:ui`, `forge lint`, `forge deploy`, and troubleshooting for common Forge errors (`403`, missing Confluence install, `createmeta` custom required fields).
  - Create one single source of truth `src/shared/contracts.ts` shared by `static/app` and `src/` resolvers so Builder A and Builder B never drift on payloads or error codes.

### H. Testing and competition readiness

- **Codegeist 2026 official rules verification (`hackathon complete rules.pdf` & `hackathon overview.pdf`):**
  - **Deadline:** Tue 22 Dec 2026 12:00 PST = **Wed 23 Dec 2026 03:00 WIB** (verified).
  - **Judging window:** **Tue 5 Jan 2027 (1:00 PM PST) – Wed 3 Feb 2027 (5:00 PM PST)** (verified). Production deployment, sharing link, and YouTube demo must remain untouched and operational through 3 Feb 2027!
  - **No post-deadline modifications (Rules §5):** Do not alter the Devpost submission or push breaking production deploys after 22 Dec 12:00 PST.
  - **Judging criteria (5 × 20% equal weight, tie-break in order):** (1) Technological Implementation, (2) Design, (3) Potential Impact, (4) Innovation/Idea, (5) Presentation.
  - **Trademark & media rule (Rules §4, p. 3):** No third-party trademarks or copyrighted music without permission. Ensure video/screenshots show ONLY fictional `Brand R / Runner X / Runner A / Runner B` and `Studio D / Desk Eight` (no ASICS, Nike, ChatGPT logos, or commercial audio).
  - **Bonus prizes:** Do **NOT** claim Best Agents (`rovo:agent`), Best MCP (`rovo:mcp`), Teamwork Graph, or Marketplace Published App unless fully implemented and verifiable. Compete purely on **Apps for Business Teams**.
- **Missing test cases & critical edge cases (beyond PRD §26's 29 cases):**
  1. **Confluence XHTML parsing (must-add unit + live tests):** `<time datetime="2027-12-31"/>` Confluence date macro; `<p>`, `<strong>`, `<br/>`, `&nbsp;` inside cells; Confluence Status macro (`<ac:structured-macro ac:name="status">`) containing `PUBLIC_OK`; multiple tables on one page (select table under `Product facts` heading); archived/trashed page (`status !== 'current'`); wrong column order vs missing required column.
  2. **Decision precedence counterexamples:** Expired/DRAFT/wrong-market fact + `coverage: 'CONFLICTING'` -> `VERIFY_FACT` (not `CONFLICT`); `fit: 'NO'` with empty `publicText` -> `NOT_FIT` (not `BAD_INPUT`); Step 1 `INSUFFICIENT`/`UNSURE` with empty `publicText` -> `REVIEW`; 0/5 mentions + 1 tracked miss -> `NO_SIGNAL` with untracked-competitor hint; alias edit making question leading -> `INVALID_INPUT` without mutating historical run.
  3. **Counting & normalization edge cases:** Markdown links `[Runner X](https://...)`; bare domains `runner-x.com`; possessives `Runner X's`; hyphen/space variants (`USB-C` / `USB C`); Unicode NFKC full-width chars; short/stopword alias rejection; brand-substring-of-model behavior.
  4. **Security & authorization tests (A09):** Forged `projectId` in resolver payload ignored in favor of `req.context.extension.project.id`; cross-user `getRun(otherUserRunId)` returns `FORBIDDEN`; `javascript:` / `http:` URLs in imported `citations` or `publicUrl` rejected; `>512 KB` import rejected; HTML `<script>` payloads in answer text, Confluence statement, and Jira summary escaped/plain-text ADF; revoked `CREATE_ISSUES` or Confluence page permission between `previewBrief` and `createIssue` blocks write and hides cached facts.
  5. **Concurrency & recovery tests (A10, practical scope):** Two simultaneous `createIssue` clicks (same user & two users on same scope) -> exactly 1 Jira issue; simulated Jira timeout -> `UNKNOWN` -> verify linking existing issue key (same-project check) AND verify unlock rejected before 60s, allowed after 60s with explicit checkbox; `createmeta` unsupported required custom field -> shows manual brief without locking scope.
  6. **Clean-install & lifecycle tests (A13):** Second Atlassian admin account + ordinary member account on a **separate test site** installing via the **production Sharing link**; test (a) Jira-only sample + Desk Eight import, (b) Confluence connected Runner X table + `PUBLIC_OK` -> `DRAFT` version invalidation, (c) Jira issue creation + duplicate click, (d) `Review update` -> `COVERED`, (e) 7-day read expiry check and `deleteRun`.
  7. **AI evaluation requirements (ONLY if Live `GD-12` is ever un-deferred post-hackathon):** Live schema validation against real `gpt-5.4-mini` Responses API output, clickable `url_citation` extraction, refusal/truncation exclusion, duplicate-event idempotency (no double OpenAI charge), and 429/timeout fallback to Import.
- **Release blockers (hard gates before GD-19 Devpost submission):**
  - All domain tests (29 §26 cases + new edge cases above) passing on actual repo code (`npm test` exit 0).
  - Real `forge lint` + `forge deploy -e production` passing cleanly.
  - Real clean-site install via production Sharing link verified by a **second account** (admin + ordinary member) covering Sample, independent `Desk Eight` import, real Confluence fact read + version change, real Jira issue creation + duplicate block, and `Review update` -> `COVERED`.
  - Public YouTube demo (<5 min, English, no unshipped features, no third-party trademarks) verified playable in an incognito browser.
  - Explicit separation maintained between simulated fixtures, planned tests, and verified live integrations in Devpost copy and test log.

---

## 5. Findings register

| ID | Severity | Source | Blocks | Effort | Affected GD Tasks |
| --- | --- | --- | --- | --- | --- |
| **FABLE-001** | **Critical** | `PRD.en.md` §19 (L456–473), §23 (L553–736); `docs/plans/geo-discovery-p0.md` (L13–23, L51–99) | **Impl & Release** | 0.5h (replan) / saves ~45–60h | GD-01–GD-20 |
| **FABLE-002** | **Critical** | `PRD.en.md` §12 (L318), §14 (L366); `docs/plans/geo-discovery-p0.md` (L83–99, L227–233) | **Implementation** | 2h (simplify) or 10h+ (CES migration) | GD-02, GD-04, GD-10, GD-12, GD-14 |
| **FABLE-003** | **Critical** | `docs/plans/geo-discovery-p0.md` (L95, L233, L261) | **Implementation** | 1h (spec fix) / avoids deadlock | GD-02, GD-10, GD-14 |
| **FABLE-004** | **Critical** | `PRD.en.md` §05 (L150), §08 (L213–215), §09 (L244), §14 (L368), §24 (L771–782); `focused-guided-review.md`; `User-main-sketch-20261218-001624.html`; `geo-discovery-p0.md` (L49, L77–99, L226–265) | **Implementation** | 1.5h (contract freeze) | GD-01, GD-03, GD-07, GD-09, GD-10 |
| **FABLE-005** | **High** | `PRD.en.md` §12 (L325–326), §14 (L352–368), §15 (L378), §21 (L504–505) | **Release** | 2–3h (Day-0 spike + parser fix) | GD-02, GD-06, GD-08, GD-10, GD-16, GD-18 |
| **FABLE-006** | **High** | `PRD.en.md` §07 (L179–203), §08 (L204–225), §24 (L796); `geo-discovery-p0.md` (L31–43, L62, L81, L232) | **Implementation** | 2–3h | GD-01, GD-05, GD-07, GD-11 |
| **FABLE-007** | **High** | `PRD.en.md` §09 (L244), §14 (L368), §27 (L1115, L1155); `geo-discovery-p0.md` (L49, L96, L99, L262, L265) | **Implementation** | Saves ~8–12h | GD-09, GD-10, GD-17, GD-18 |
| **FABLE-008** | **High** | `PRD.en.md` §15 (L370–390), §16 (L391–410); `geo-discovery-p0.md` (L84, L234) | **Release (if Live enabled)** | Deferred (0h now) / 16–22h if built | GD-12, GD-14 |
| **FABLE-009** | **High** | `PRD.en.md` §11 (L280–305), §24 (L771–782); `focused-guided-review.md`; `User-main-sketch-20261218-001624.html` | **Release** | 3–4h | GD-03, GD-07, GD-09, GD-13 |
| **FABLE-010** | **High** | `PRD.en.md` §18 (L436–454), §26 (L1064–1103); `geo-discovery-p0.md` (L89, L200–235) | **Release** | 3–4h (saves ~6h by dropping load test) | GD-01, GD-07, GD-14, GD-15, GD-18 |
| **FABLE-011** | **Medium** | `PRD.en.md` §05 (L152–158), §14 (L359), §25 (L1031–1063) | **Release** | 2h | GD-06, GD-18 |
| **FABLE-012** | **Medium** | `PRD.en.md` §13 (L335–340), §16 (L399–402) | **Implementation** | 1.5h | GD-04, GD-10, GD-11 |
| **FABLE-013** | **Medium** | `PRD.en.md` §19 (L456–473), §23 (L553–736) | **Implementation** | 1h | GD-01, GD-02 |
| **FABLE-014** | **Low** | `docs/plans/geo-discovery-p0.md` (L60–92 vs L109–236; L132–134) | **Neither** | 0.25h | Plan hygiene |
| **FABLE-015** | **Low** | `PRD.en.md` §21 (L508–515), §28 (L1165–1192); `hackathon complete rules.pdf` (p. 1, 3–4) | **Release** | 0.5h | GD-17, GD-19, GD-20 |

---

### Detailed Finding Entries

#### `FABLE-001` — Unacknowledged Zero-Progress Schedule Crisis & Unpriced Review Scope Explosion
- **Severity:** Critical
- **Source:** `PRD.en.md` §19 (L456–473), §23 (L553–736); `docs/plans/geo-discovery-p0.md` (L13–23, L51–99, L257–265)
- **Specific problem:** At 19 Dec ~20:00 WIB, zero code or Forge scaffolding exists, yet the approved plan still carries a 57.5-hour baseline (designed to start 17 Dec) PLUS ~30–44 hours of unpriced Gate 1/2 engineering additions, against only ~30–48 realistic combined builder-hours remaining before the Tue 22 Dec 18:00 WIB internal freeze.
- **Evidence:** Repository listing at `52a4779` contains only markdown docs, hackathon PDFs, and `vendor/gstack`; `PRD.en.md` §23 sums to 57.5h (29h A + 28.5h B); `docs/plans/geo-discovery-p0.md` L63–99 and L257–265 add multi-generation conditional reservations, admin reconciliation, manual reservation locking, atomic quota admission, and 10-session cross-project load rehearsals with zero hours added.
- **Concrete failure scenario:** Builders attempt the full amended plan on 20 Dec, stall inside Forge storage concurrency and OpenAI async edge cases, miss the 21 Dec production deployment and clean-site test, and either fail to submit or submit a broken installation link that fails Codegeist Stage One screening.
- **Recommended correction:** Immediately lock onto **Scenario 2 (~35–42 builder-hours)**: defer Live mode (`GD-12`) now, remove Gate 1/2 enterprise over-engineering (see FABLE-002, FABLE-003, FABLE-007), and enforce a hard feature freeze on Mon 21 Dec 12:00 WIB to protect clean-site testing and video production.
- **Estimated implementation effort:** 0.5 hours to align; **saves ~45–60 builder-hours**.
- **Affected GD task IDs:** `GD-01` through `GD-20`.
- **Blocking status:** **Blocks implementation and release.**

#### `FABLE-002` — Standard Forge KVS Cannot Implement Approved Conditional Generation & Guarded Writes (+ 48h TTL Ghost-Key Trap)
- **Severity:** Critical
- **Source:** `PRD.en.md` §12 (L318), §14 (L366), §24 (L762); `docs/plans/geo-discovery-p0.md` (L83–99, L227–233, L261–265)
- **Specific problem:** The architecture specifies flat Forge KVS (`@forge/kvs`) using `keyPolicy: 'FAIL_IF_EXISTS'`, but Gate 1/2 mandates generation-checked conditional reservation transitions, atomic quota admission, competing-reconciler mutual exclusion, and deletion-marker guarded attempt writes. Standard KVS `kvs.set()` only supports `OVERRIDE` and `FAIL_IF_EXISTS` (existence-only, no compare-and-swap), and standard KVS `kvs.transact()` has no `.check()` or attribute filter conditions (those require Forge Custom Entity Store declared under `app.storage.entities` in `manifest.yml`). Additionally, Forge KVS TTL deletes asynchronously (up to 48 hours), during which expired keys still cause `FAIL_IF_EXISTS` to fail.
- **Evidence:** Official Atlassian Forge Storage / KVS API & Transactions documentation (verified in Section 7).
- **Concrete failure scenario:** Builder B begins implementing `src/infra/store.ts` on flat KVS and hits an API wall trying to write conditional generation transitions, forcing a mid-sprint schema migration to Custom Entities (which carry strict manifest schema rules), or attaches a TTL to reservation/quota keys and triggers 48-hour ghost-key lockouts.
- **Recommended correction:** Stay on standard KVS for P0, drop multi-generation CAS transactions, use `keyPolicy: 'FAIL_IF_EXISTS'` **strictly without TTL** on `handoff:{projectId}:{scopeHash}`, and handle `PENDING` -> `CREATED`/`UNKNOWN` + human-verified unlock via explicit `kvs.set`/`kvs.delete` after a 60-second cooldown. (Only migrate to Custom Entity Store post-hackathon if multi-generation OCC is truly needed.)
- **Estimated implementation effort:** ~2 hours to implement simplified `store.ts` (avoids ~10–14 hours of Custom Entity Store migration & testing).
- **Affected GD task IDs:** `GD-02`, `GD-04`, `GD-10`, `GD-12`, `GD-14`.
- **Blocking status:** **Blocks implementation.**

#### `FABLE-003` — Impossible Distributed Guarantee ("Confirmed Noncreation & Previous Worker Termination")
- **Severity:** Critical
- **Source:** `docs/plans/geo-discovery-p0.md` (L95, L233, L261)
- **Specific problem:** Gate 2 requires proving both Jira non-creation and termination of the prior worker before allowing a subsequent reservation generation. Neither is programmatically provable in Forge + Jira Cloud: Jira `POST /rest/api/3/issue` has no idempotency key, JQL search is eventually consistent, and Forge provides no API to inspect or terminate a resolver invocation.
- **Evidence:** Official Jira Cloud REST API v3 documentation (no `Idempotency-Key`, eventual consistency on `/rest/api/3/search/jql`) and Forge runtime limits (25-second resolver hard execution ceiling, no process-control API).
- **Concrete failure scenario:** A transient timeout leaves a handoff in `UNKNOWN`. Because neither Jira search nor Forge can mathematically prove non-creation or worker death, the hold becomes permanently wedged—or builders waste a full day building a fragile heartbeat/JQL polling mechanism that still fails under network partitions.
- **Recommended correction:** Replace with honest at-most-once semantics + human reconciliation: embed a non-sensitive `GEO-HANDOFF:<shortHash>` marker in the Jira ADF description, enforce a 60-second cooldown (`> 2×` Forge's 25s resolver ceiling) before permitting unlock, and allow a permitted user (`CREATE_ISSUES`) to either link a verified Jira key (`GET /rest/api/3/issue/{key}`) or explicitly acknowledge manual Jira verification to unlock.
- **Estimated implementation effort:** ~1 hour spec change + included in 3h `GD-10`.
- **Affected GD task IDs:** `GD-02`, `GD-10`, `GD-14`.
- **Blocking status:** **Blocks implementation.**

#### `FABLE-004` — Cross-Document Contradictions Across PRD, Guided Design, Wireframe, and Plan
- **Severity:** Critical
- **Source:** `PRD.en.md` §05 (L150), §08 (L213–215), §09 (L244), §14 (L368), §24 (L771–782); `docs/designs/focused-guided-review.md` (L19–27); `docs/designs/User-main-sketch-20261218-001624.html` (L27–46); `docs/plans/geo-discovery-p0.md` (L49, L77–99, L226–265)
- **Specific problem:** Ten concrete mismatches exist across the four governing documents (cataloged in Section 3, `I-01` through `I-10`), notably: URL query parameters forbidden vs preserved, freeform FAQ editing vs undefined "approved wording options", rejecting blank page evidence breaking early `NOT_FIT` exits, phantom `requirementId` schema, manual handoff locking, admin-only reconciliation, and missing resolver definitions.
- **Evidence:** Direct line-by-line comparison in Section 3.
- **Concrete failure scenario:** Builder A implements `Product` URL validation rejecting query strings and sends freeform `proposedWording` + `{ fit: 'NO', publicText: '' }`, while Builder B's resolver rejects blank `publicText`, rejects freeform `proposedWording`, and expects `requirementId` arrays—causing integration breakdown on Sun 20 Dec evening.
- **Recommended correction:** Before coding `GD-03`/`GD-04`, both builders jointly author and commit a single `src/shared/contracts.ts` resolving every row of Section 3 (`I-01`–`I-10`) using the concrete amendments in Section 9.
- **Estimated implementation effort:** 1.5 hours (Hour 1–2 joint alignment).
- **Affected GD task IDs:** `GD-01`, `GD-03`, `GD-07`, `GD-09`, `GD-10`.
- **Blocking status:** **Blocks implementation.**

#### `FABLE-005` — Forge Platform Compatibility Traps (Manifest Egress Syntax, Cross-Product Install Link, 25s Resolver Timeout, `mypermissions` Query Params)
- **Severity:** High
- **Source:** `PRD.en.md` §12 (L325–326), §14 (L352–368), §15 (L378), §21 (L504–505), §24 (L812)
- **Specific problem:** (1) `permissions.external.fetch.backend` specifies `https://api.openai.com` instead of bare domain `api.openai.com`. (2) `app.compatibility` (`jira: required: true`, `confluence: required: false`) is immutable once installed and requires explicit multi-product approval on a site via Sharing links—completely untested. (3) Standard Forge UI resolvers have a **25-second** timeout, risking `WRITE_UNKNOWN` if `createIssue` chains 5–6 sequential Jira/Confluence/KVS calls. (4) `GET /rest/api/3/mypermissions` requires explicit `permissions=...` query params on Jira Cloud.
- **Evidence:** Official Atlassian Forge Manifest Permissions, App Compatibility, Invocation Limits, and Jira REST v3 docs (Section 7).
- **Concrete failure scenario:** `forge lint` rejects `https://api.openai.com`; or a judge installs via the Sharing link only onto Jira and hits an unhandled 401/403 error on Step 2; or `createIssue` exceeds 25s during paginated `createmeta` lookup and strands the handoff in `UNKNOWN`.
- **Recommended correction:** Execute a mandatory 2–3 hour **Day-0 Forge Spike (`GD-02`)** verifying `jira:projectPage`, `app.compatibility`, `api.asUser().requestConfluence()`, `mypermissions?projectId=...&permissions=BROWSE_PROJECTS,CREATE_ISSUES`, `createmeta`, and `FAIL_IF_EXISTS` on a provisioned site; parallelize read checks in `createIssue` and avoid re-paginating `createmeta` on final click; omit `external.fetch.backend` entirely when Live is deferred (or use bare `'api.openai.com'` if ever enabled).
- **Estimated implementation effort:** 2–3 hours (within `GD-02` + `GD-08`).
- **Affected GD task IDs:** `GD-02`, `GD-06`, `GD-08`, `GD-10`, `GD-16`, `GD-18`.
- **Blocking status:** **Blocks release (and `GD-02` spike blocks downstream backend work).**

#### `FABLE-006` — Decision Hierarchy Precedence Bugs & Counting Edge Cases (`CE-1` through `CE-8`)
- **Severity:** High
- **Source:** `PRD.en.md` §07 (L179–203), §08 (L204–225), §24 (L796); `docs/plans/geo-discovery-p0.md` (L31–43, L62, L81, L232)
- **Specific problem:** (1) Rule 4 (`CONFLICT` including *"site states the opposite"*) precedes Rule 5 (`VERIFY_FACT`), causing expired/DRAFT/wrong-market facts to output `CONFLICT` instead of `VERIFY_FACT`. (2) Blank page evidence rejection breaks early `NOT_FIT`/`REVIEW` exit. (3) "Active" fact rows and concurrent `PUBLIC_OK` + `DRAFT` behavior are undefined. (4) Automatic "negative answer flagging" (`PRD.en.md` L188) has no deterministic algorithm. (5) Markdown link `[label](url)` and bare-domain stripping are underspecified. (6) Short/stopword aliases cause rampant false positives. (7) 0/5 mentions with untracked competitors silently yields `NO_SIGNAL` without diagnostic guidance. (8) Alias edits must create a new derived `Run` rather than mutating immutable run history.
- **Evidence:** Counterexamples `CE-1` through `CE-8` in Section 4.D.
- **Concrete failure scenario:** A judge tests the Singapore-only variation from `focused-guided-review.md` and marks the Indonesia page `Conflicting` -> the app shows `CONFLICT` instead of `VERIFY_FACT`; or a user pastes ChatGPT output with `[Runner X](https://...)` markdown links and the URL stripper erases the Runner X mention, causing a false `READY`.
- **Recommended correction:** Split Rule 4 into `4a` (conflicting *valid active* Confluence rows) before `5` (`VERIFY_FACT`) and `5b` (page conflicts with the *verified valid* fact) after `5`; allow empty `publicText` for Step 1/2 early exits; codify exact markdown-link/bare-domain/punctuation tokenization and alias length/stopword guards in `mentions.ts`; make alias recomputation create an immutable derived run.
- **Estimated implementation effort:** 2–3 hours (inside `GD-01`, `GD-05`, `GD-07`).
- **Affected GD task IDs:** `GD-01`, `GD-05`, `GD-07`, `GD-11`.
- **Blocking status:** **Blocks implementation of `decision.ts` and `mentions.ts`.**

#### `FABLE-007` — Counterproductive Gate 1/2 Policies (Restricted Brief Editing, Manual Handoff Lock, Admin-Only Reconciliation)
- **Severity:** High
- **Source:** `PRD.en.md` §09 (L244), §14 (L368), §27 (L1115, L1155), §28 (L1176); `docs/plans/geo-discovery-p0.md` (L49, L82, L96, L99, L246, L262, L265)
- **Specific problem:** Three owner-approved amendments from previous reviews actively degrade product usability, contradict the PRD and video script, and add ~8–12 hours of unnecessary build/test work: (1) restricting brief edits to undefined "approved wording options", (2) locking a production scope before showing a copyable manual brief, and (3) restricting `UNKNOWN` reconciliation solely to Jira project administrators (`ADMINISTER_PROJECTS`).
- **Evidence:** Detailed decision challenges in Section 6 (Decisions 3, 4, and 5).
- **Concrete failure scenario:** A judge using a standard non-admin member account on a project with one custom required field clicks "View manual brief", closes the tab without creating a Jira ticket, and permanently deadlocks that product+topic for every user in the project; or during the demo video, the presenter cannot revise the FAQ wording as scripted in `PRD.en.md` §28 L1176.
- **Recommended correction:** Revert all three policies to clean, practical rules: (1) keep `Verified fact`, `Source/version`, and `Observation` server-constructed & read-only while allowing sanitized plain-text editing of `Summary`, `Requested edit`, and `Suggested FAQ draft` (clearly labeled as marketer draft); (2) never lock scope for manual briefs (allow optional post-creation issue-key linking); (3) authorize any user with `BROWSE_PROJECTS` + `CREATE_ISSUES` to reconcile `UNKNOWN` after the 60s cooldown.
- **Estimated implementation effort:** **Saves ~8–12 builder-hours**.
- **Affected GD task IDs:** `GD-09`, `GD-10`, `GD-17`, `GD-18`.
- **Blocking status:** **Blocks implementation of `GD-09` and `GD-10`.**

#### `FABLE-008` — Live OpenAI Provider Cost, Retry Double-Billing, 3-Attempt Fragility, and Public Install-Link Billing Exposure
- **Severity:** High *(if Live mode is enabled; mitigated to Low if `GD-12` is deferred)*
- **Source:** `PRD.en.md` §15 (L370–390), §16 (L391–410); `docs/plans/geo-discovery-p0.md` (L84, L234)
- **Specific problem:** (1) `web_search` adds `$10/1k` tool fees + search-content input tokens across up to 6 searches per 3-attempt run. (2) `@forge/events` at-least-once delivery + automatic exponential backoff retries can double-bill OpenAI if a consumer throws after dispatch. (3) Running exactly 3 attempts with a 3-valid-answer minimum means a single transient failure wastes the whole run (`NEED_MORE`). (4) `store: false` still allows up to 30 days of OpenAI abuse-monitoring log retention. (5) Enabling Live in production behind a public Codegeist Sharing link exposes the team's OpenAI API billing across arbitrary external installs during the 30-day judging window.
- **Evidence:** Official OpenAI Responses API, `web_search` pricing, Data Controls docs, and Forge Async Events delivery docs (Section 7).
- **Concrete failure scenario:** A judge installs the app on two test sites, runs Live, hits one OpenAI timeout -> `NEED_MORE` -> retries -> Forge retries an unhandled error -> double-charged calls and a failed demo impression.
- **Recommended correction:** **Defer `GD-12` immediately for Codegeist 2026** (disclose transparently in Devpost and release notes per `PRD.en.md` §04/§19/§24). If built post-hackathon: use bare `api.openai.com` egress, claim attempt key before HTTP dispatch, never throw retryable errors post-dispatch, run 4 attempts or allow 1 top-up, disclose 30-day OpenAI abuse logs explicitly, and enforce a strict OpenAI org monthly spend cap.
- **Estimated implementation effort:** **0 hours now (saves ~16–22 hours)**; 16–22 hours post-hackathon.
- **Affected GD task IDs:** `GD-12`, `GD-14`.
- **Blocking status:** **Blocks release if Live is claimed/enabled; non-blocking if `GD-12` is deferred.**

#### `FABLE-009` — Guided Review UX & Accessibility Gaps (Step 3 Fact Blindness, Missing Controls, CSS Radio-Hack, Judge Onboarding Friction)
- **Severity:** High
- **Source:** `PRD.en.md` §11 (L280–305), §27 (L1118–1155); `docs/designs/focused-guided-review.md` (L19–27); `docs/designs/User-main-sketch-20261218-001624.html` (L27–46)
- **Specific problem:** (1) Step 3 hides the approved Confluence fact statement right when the reviewer compares page copy against it. (2) Wireframe omits `Products` nav, Step 1 `Too few relevant answers`/`Unsure` options, Step 3 text-paste/capture-date/conditional-reason inputs, and mislabels valid Answer 3 as *"excluded"*. (3) Wireframe relies on hidden CSS radio inputs instead of accessible semantic React tabs/buttons with `aria-live` announcements. (4) Judges on a clean site face friction constructing a 7-column Confluence table, locating numeric page IDs, and formatting `Desk Eight` batch JSON by hand.
- **Evidence:** Direct inspection of `User-main-sketch-20261218-001624.html` (L27–46) and `.png` vs `focused-guided-review.md` and `PRD.en.md` §11 & §27.
- **Concrete failure scenario:** A judge opens Step 3, forgets the exact price/size clause from Step 2, flips back and forth annoyed; or tries Test C (`Desk Eight`), copies the full JSON fixture instead of only `batch`, gets rejected with no helper, and gives Design a low score.
- **Recommended correction:** Pin a 1-line read-only *"Approved fact"* summary card in Step 3; build semantic accessible stepper buttons + `aria-live` status + 360px vertical stacking; accept Confluence page URLs (auto-parsing numeric page IDs); include 1-click **"Copy Confluence table template"** and **"Load Desk Eight sample batch"** helpers in the UI.
- **Estimated implementation effort:** 3–4 hours (folded into `GD-03`, `GD-07`, `GD-13`).
- **Affected GD task IDs:** `GD-03`, `GD-07`, `GD-09`, `GD-13`.
- **Blocking status:** **Blocks release quality (20% Design criterion).**

#### `FABLE-010` — Unexecuted Test Suite, Missing Critical Edge Cases, and Over-Engineered Load Rehearsal
- **Severity:** High
- **Source:** `PRD.en.md` §18 (L436–454), §26 (L1064–1103); `docs/plans/geo-discovery-p0.md` (L89, L200–235, L264)
- **Specific problem:** Zero automated tests exist in the repository. Meanwhile, Gate 1/2 mandates a costly 10-session cross-project midnight-UTC load rehearsal while omitting far more probable judge-breaking tests: Confluence `<time>`/`<p>`/`&nbsp;` XHTML parsing, `CE-1`..`CE-8` logic edge cases, `javascript:` URL/XSS sanitization, and second-account cross-product Sharing link install verification.
- **Evidence:** Repo file tree + comparison of `PRD.en.md` §26 vs `docs/plans/geo-discovery-p0.md` L200–235.
- **Concrete failure scenario:** Builders waste hours rigging a 10-session concurrency harness while missing a Confluence `<time datetime="2027-12-31"/>` date lozenge bug that breaks every judge's connected Confluence test.
- **Recommended correction:** Replace the 10-session load test with a focused, fast **Vitest** unit test suite covering all 29 §26 cases + 15 new edge cases (Confluence XHTML, `CE-1`–`CE-8`, XSS/URL validation, resolver authz mocks) PLUS a mandatory live **Clean-Site Judge Rehearsal (`GD-18`)** on a separate site with two accounts.
- **Estimated implementation effort:** 3–4 hours (**saves ~6 hours** by cutting load harness).
- **Affected GD task IDs:** `GD-01`, `GD-06`, `GD-07`, `GD-14`, `GD-15`, `GD-18`.
- **Blocking status:** **Blocks release.**

#### `FABLE-011` — Fragile Confluence Storage Format XHTML Parsing
- **Severity:** Medium
- **Source:** `PRD.en.md` §05 (L152–158), §14 (L359), §25 (L1031–1063)
- **Specific problem:** Real Confluence Cloud storage XHTML wraps cells in `<p>`, emits `<time datetime="2027-12-31" />` when users insert dates with `//`, inserts `&nbsp;`, may put status lozenges inside `<ac:structured-macro ac:name="status"><ac:parameter ac:name="title">PUBLIC_OK</ac:parameter></ac:structured-macro>`, and pages may contain multiple tables.
- **Evidence:** Official Confluence Cloud REST API v2 `body-format=storage` XHTML behavior (`PRD.en.md` §25 assumes plain text cells without accounting for Confluence editor markup).
- **Concrete failure scenario:** A judge creates the Confluence table using Confluence's native date picker (`//`) or status lozenge; a naive text stripper drops `<time datetime="..."/>` (which has empty inner text!), yielding an empty `validUntil` -> false `MALFORMED_TABLE` failure.
- **Recommended correction:** Use a lightweight, non-executing pure-JS XML/HTML parser (e.g., `fast-xml-parser` or `htmlparser2` — never regex) that extracts text nodes, reads `datetime` attributes from `<time>` tags, reads `title` parameter from status macros (or flags unsupported macros cleanly), decodes entities (`&nbsp;`, `&amp;`), trims whitespace, selects the table under the `Product facts` heading (or sole matching 7-column table), and returns exact row/column error messages on schema failure.
- **Estimated implementation effort:** 2 hours (inside `GD-06`).
- **Affected GD task IDs:** `GD-06`, `GD-18`.
- **Blocking status:** **Blocks release (Judge Test D).**

#### `FABLE-012` — KVS History Index Scaling, Historical Product Snapshots, and Jira Closure Semantics
- **Severity:** Medium
- **Source:** `PRD.en.md` §13 (L335–340), §16 (L399–402); `docs/plans/geo-discovery-p0.md` (L96, L262)
- **Specific problem:** (1) Storing a user's run list in a single mutable KVS array risks 240 KiB `MAX_SIZE` blowup and concurrent lost updates. (2) Referencing only `productId` + `productRevision` breaks History display if a profile is edited/deleted. (3) Checking Jira "closure" by status name fails across custom workflows (`Done`, `Published`, `Closed`), and using KVS TTL for the 30-day closed handoff index conflicts with `FAIL_IF_EXISTS`.
- **Evidence:** Official Forge KVS 240 KiB value limit, `WhereConditions.beginsWith` prefix queries, and Jira `statusCategory.key` model.
- **Concrete failure scenario:** Two tabs create runs simultaneously and overwrite each other in the history array; or deleting a product crashes the History screen; or a Jira workflow with status `"Published"` (`statusCategory.key === 'done'`) is never recognized as closed.
- **Recommended correction:** Index runs via prefix keys (`run:{projectId}:{accountId}:{invertedTs}:{runId}`); embed an immutable `productSnapshot` inside each `Run`; mark handoffs `CLOSED` on confirmed `reviewUpdate` (`Page updated`) or Jira `statusCategory.key === 'done'`, storing `closedAt` explicitly (no TTL on reservation keys).
- **Estimated implementation effort:** 1.5 hours (inside `GD-04`, `GD-10`, `GD-11`).
- **Affected GD task IDs:** `GD-04`, `GD-10`, `GD-11`.
- **Blocking status:** **Blocks implementation of `store.ts`.**

#### `FABLE-013` — Single-Builder Platform Bottleneck on Builder B
- **Severity:** Medium
- **Source:** `PRD.en.md` §19 (L456–473), §23 (L553–736)
- **Specific problem:** 100% of Forge runtime, storage, Confluence, Jira, security, deployment, and clean-install tasks reside with Builder B, creating a hard integration bottleneck if Builder B hits any Atlassian platform snag.
- **Evidence:** PRD §23 task ownership (Builder B owns `GD-02, 04, 06, 08, 10, 12, 14, 16, 18, 20`).
- **Concrete failure scenario:** Builder B loses 4 hours troubleshooting cross-product Confluence scopes on Sun 20 Dec, stalling Builder A's integration of `GD-07`–`GD-11` until Monday.
- **Recommended correction:** Builder A builds against a typed local mock adapter implementing `src/shared/contracts.ts` so UI + domain logic reach 100% completion independently; once Builder B finishes the `GD-02` spike, Builder A can also take pure TypeScript helpers (ADF builder in `brief.ts`, Confluence XHTML parser in `confluence.ts` with unit fixtures!) to rebalance load evenly.
- **Estimated implementation effort:** 1 hour (contract + mock bridge setup).
- **Affected GD task IDs:** `GD-01`, `GD-02`, `GD-06`, `GD-08`.
- **Blocking status:** **Non-blocking, high delivery leverage.**

#### `FABLE-014` — Duplicated `autoplan-accepted` Sections & Artifact Noise in `docs/plans/geo-discovery-p0.md`
- **Severity:** Low
- **Source:** `docs/plans/geo-discovery-p0.md` (L60–92 duplicated at L109–115, L150–155, L183–187, L225–236; L132–134 duplicated)
- **Specific problem:** Identical review requirement blocks appear twice in the implementation plan, inviting divergence if one block is amended later.
- **Evidence:** Direct inspection of `docs/plans/geo-discovery-p0.md`.
- **Concrete failure scenario:** A builder updates or follows one copy of the `autoplan-accepted:eng` bullets while overlooking an amended requirement in the other.
- **Recommended correction:** Deduplicate the plan into one single authoritative Execution Spec section if/when the owner approves the Section 9 amendments.
- **Estimated implementation effort:** 15 minutes.
- **Affected GD task IDs:** Documentation hygiene.
- **Blocking status:** **Non-blocking.**

#### `FABLE-015` — Codegeist 2026 Judging-Window Persistence & Trademark Hygiene
- **Severity:** Low
- **Source:** `PRD.en.md` §21 (L508–515), §28 (L1165–1192); `hackathon complete rules.pdf` (p. 1, 3–4)
- **Specific problem:** Codegeist judging runs **5 Jan – 3 Feb 2027**, Official Rules §5 prohibit altering submissions after **22 Dec 2026 12:00 PST**, and Rules §4 prohibit unpermissioned third-party trademarks or copyrighted music in videos.
- **Evidence:** `hackathon complete rules.pdf` §1, §4, §5.
- **Concrete failure scenario:** Team deploys a post-deadline refactor to the Forge `production` environment during January judging and breaks the judges' installed app, or includes a ChatGPT/ASICS logo screenshot in the YouTube video.
- **Recommended correction:** Freeze the Forge `production` environment completely after GD-20 sign-off until 4 Feb 2027 (use a separate `staging` environment or new app ID for any post-hackathon work), and audit the final video/Devpost screenshots for zero third-party logos or copyrighted audio.
- **Estimated implementation effort:** 30 minutes (checklist item in `GD-17`/`GD-20`).
- **Affected GD task IDs:** `GD-17`, `GD-19`, `GD-20`.
- **Blocking status:** **Blocks release compliance.**

---

## 6. Previous decision assessment

Independent challenge of all seven decisions previously approved by the project owner:

| # | Approved Decision | Verdict | Concise Rationale | Strongest Alternative | Consequences of Following Recommendation |
| --- | --- | --- | --- | --- | --- |
| **1** | **Checkpoint-based release forecasting** (`uc1a`) | **AGREE WITH MODIFICATIONS** | Forecasting demo vs release separately from evidenced progress is disciplined and prevents wishful shipping. However, the checkpoint currently forecasts against an unfeasible 88–102h scope instead of immediately re-baselining on 19 Dec evening. | Keep checkpoint forecasting, **re-baselined immediately to Scenario 2 (~35–42h)** with hard Go/No-Go gates at Sun 20 Dec 14:00 WIB (Forge+Confluence+Jira vertical slice), Mon 21 Dec 12:00 WIB (feature freeze), and Tue 22 Dec 12:00 WIB (clean-site judge pass). | Gives the two builders a realistic, truthful schedule with ~15–20% contingency before the hard deadline instead of discovering a fatal slip on 21 Dec night. |
| **2** | **Shared duplicate protection across real imports and Live** (`d1a`) | **AGREE** | Real imported observations and Live answers represent the same production website claim; sharing one `scopeHash` across non-simulated modes prevents duplicate Jira copy tasks while keeping `SIMULATED` isolated for safe demos. Nearly zero extra implementation cost. | Retain shared production `scopeHash` across `USER_SUPPLIED` and `LIVE` (isolating `SIMULATED`), while aligning `publicUrl` canonicalization strictly with PRD §05 (no query parameters in P0). | Prevents real cross-channel duplicate tickets at near-zero code cost and keeps demo runs cleanly separated from production runs. |
| **3** | **Restricted editorial brief editing** (`d2a`: validated summary & approved wording options only) | **DISAGREE** | Directly contradicts `PRD.en.md` §09/§28 (*"revise the FAQ"*), invents *"approved wording options"* that do not exist in the Confluence table schema (§25), and solves the wrong threat—the copywriter in Jira owns final brand copy and does not auto-publish. Protecting fact integrity only requires keeping `Verified fact`, `Source/version`, and `Observation` immutable and server-constructed. | Keep `Verified fact` (verbatim Confluence `statement` + `pageVersion`), `Observation counts`, and `Review criteria` **strictly read-only and server-generated**; allow plain-text editing on `Summary`, `Requested edit`, and `Suggested FAQ draft` (labeled *"Marketer draft — verify against approved fact above"*). | Preserves genuine editorial usability, matches the video script, eliminates inventing a new Confluence options schema, and still guarantees zero alteration of approved product facts or provenance. |
| **4** | **Manual Jira handoff reservations** (`uc2a`: reserve scope before showing manual brief, hold until reconciled) | **DISAGREE** | Causes self-inflicted deadlocks: if a user opens a manual brief on a project with custom required fields and closes the tab without creating a Jira ticket, the scope is locked across the entire project until reconciled—even though the app cannot control manual Jira creation anyway (`geo-discovery-p0.md` L99 admits this!). Also adds ~3–5h of state/race complexity for negative UX value. | When `createmeta` detects unsupported required fields, render the read-only copyable brief **without reserving/locking scope**, clearly warning that duplicate checks do not apply to manual Jira creation, and offer an optional *"Link manually created issue key"* action afterward. | Eliminates self-inflicted project lockouts, saves ~3–5 hours of build/test time, and delivers clean manual fallback UX on exotic Jira projects. |
| **5** | **Administrator-authorized reconciliation** (`p1b`: only project admins may reconcile a hold) | **DISAGREE** *(for P0)* | Locks out ordinary marketers and judge test accounts (`PRD.en.md` §27 L1115 requires only `BROWSE_PROJECTS` + `CREATE_ISSUES`), conflates Jira project configuration administration with routine ticket deduplication, and adds role-differentiated UI + test scope under a 70-hour deadline. | Allow any user with `BROWSE_PROJECTS` + `CREATE_ISSUES` to reconcile `UNKNOWN` by either (a) linking an existing issue key verified via `GET /rest/api/3/issue/{key}` in the same project, or (b) unlocking after a mandatory 60-second cooldown + explicit verification checkbox. Defer admin-only toggle to post-hackathon enterprise settings. | Ordinary users and judges can self-recover from transient Jira timeouts; saves ~5–7 hours; security remains intact because users still only exercise permissions Jira already grants them (`CREATE_ISSUES`). |
| **6** | **One evidence source per guided review step** (`focused-guided-review.md`) | **AGREE WITH MODIFICATIONS** | Sequential attention (1. Compare answers -> 2. Check fit -> 3. Review page) reduces cognitive load, prevents leading-with-copy bias, and creates a crisp narrative for a 4-minute hackathon demo. However, hiding the approved fact in Step 3 hurts comparison accuracy, and upstream blockers should short-circuit visibly. | Keep the 3-step structure, **plus:** (a) pin a compact 1-line read-only *"Approved fact"* summary banner in Step 3 above the pasted page text; (b) add Step 1 `Too few relevant answers`/`Unsure` options and Step 3 paste/date/conditional-reason controls; (c) short-circuit immediately on `INVALID_INPUT`/`NEED_MORE`/`NO_SIGNAL` and banner-alert Confluence `VERIFY_FACT`/`CONFLICT` in Step 2. | Retains low cognitive load and strong demo flow while eliminating memory-recall friction in Step 3 and preventing wasted clicks on blocked runs. |
| **7** | **Deferring Live if mandatory validation is threatened** (`PRD.en.md` §04, §19, §24) | **AGREE** *(execute immediately today)* | At 0% built with ~36–48 combined hours remaining, attempting OpenAI Live (`GD-12`) + async queues + quotas + retries directly threatens Confluence, Jira, clean-site installation, and the YouTube demo—none of which are optional for Codegeist. Judges can verify full non-hardcoded Forge + Jira + Confluence depth via Sample + independent JSON/Card Imports without external AI credentials. | **Trigger the deferral now (19 Dec evening):** explicitly mark `GD-12` as deferred/roadmap, omit `api.openai.com` egress and `OPENAI_API_KEY` from the Codegeist build, remove Live claims from video/Devpost, and focus 100% of engineering capacity on an airtight Jira + Confluence + Import + Clean-Install submission. | Frees ~16–22 critical builder-hours, removes external billing/API outage risk during the 30-day judging window, and dramatically increases odds of a polished, bug-free Codegeist entry. |

---

## 7. Architecture feasibility matrix

Every material Atlassian Forge, Jira Cloud, Confluence Cloud, and OpenAI platform assumption classified independently against official documentation:

| Platform Assumption | Classification | Verification Notes & Official Source | Required Experiment / Action |
| --- | :---: | --- | --- |
| **Forge `nodejs24.x` runtime & `jira:projectPage` Custom UI module** | **VERIFIED** | Supported runtime (`nodejs24.x`, `nodejs26.x`) and standard `jira:projectPage` module with React Custom UI via `@forge/bridge`. Sources: [Forge Node.js runtime](https://developer.atlassian.com/platform/forge/runtime-reference/nodejs-runtime/), [Jira Project Page module](https://developer.atlassian.com/platform/forge/manifest-reference/modules/jira-project-page/). | Confirm clean `forge create`, React static bundle path, and rendering in `GD-02`. |
| **Trusted resolver context (`req.context.accountId`, `cloudId`, `extension.project.id`) vs untrusted client `getContext()`** | **VERIFIED** | Official Atlassian App Context Security docs confirm `req.context` in backend Forge resolvers is platform-signed and unalterable by browsers; client-side `getContext()` is untrusted. Source: [App context security](https://developer.atlassian.com/platform/forge/app-context-security/). | Log and assert `req.context.extension.project.id` & `accountId` in `GD-02`; never accept `projectId` or `accountId` from UI payloads. |
| **Cross-product manifest `app.compatibility` (`jira: required: true`, `confluence: required: false`) + `api.asUser().requestConfluence()`** | **REQUIRES EXPERIMENT** | Supported per docs, **but** (1) `app.compatibility` is immutable once deployed with installs, (2) app must be installed on *both* Jira and Confluence on the target site for Confluence API calls to succeed, and (3) Sharing link UX for external admins installing optional Confluence needs live verification. Sources: [App compatibility](https://developer.atlassian.com/platform/forge/app-compatibility/), [Distribute your apps](https://developer.atlassian.com/platform/forge/distribute-your-apps/). | **Mandatory Day-0 & Pre-Release Experiment:** Verify `forge deploy` + `forge install` on Jira+Confluence dev site in `GD-02`, then verify external Sharing installation link on a **2nd clean site** (both Jira-only and Jira+Confluence) in `GD-16`/`GD-18`. |
| **Minimum OAuth scopes: `read:jira-work`, `write:jira-work`, `read:page:confluence`, `storage:app`** | **VERIFIED** | Verified sufficient for `GET /rest/api/3/mypermissions`, `GET /rest/api/3/issue/createmeta/{project}/issuetypes[/{id}]`, `POST /rest/api/3/issue`, `GET /rest/api/3/issue/{key}`, `POST /rest/api/3/search/jql`, `GET /wiki/api/v2/pages/{id}?body-format=storage`, and `@forge/kvs`. Sources: [Jira permissions](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-permissions/), [Jira issues](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issues/), [Confluence pages v2](https://developer.atlassian.com/cloud/confluence/rest/v2/api-group-page/), [Forge KVS](https://developer.atlassian.com/platform/forge/storage-reference/kvs-api/). | Verify `mypermissions` passes explicit `permissions=BROWSE_PROJECTS,CREATE_ISSUES` query param (required on Jira Cloud) and verify `asUser()` consent prompt in `GD-02`. |
| **Confluence v2 `GET /wiki/api/v2/pages/{id}?body-format=storage` returns XHTML + `version.number` + `status`** | **VERIFIED** | Verified. Note: body is empty unless `body-format=storage` is passed; storage format is XHTML containing `<p>`, `&nbsp;`, `<time datetime="..."/>`, and `<ac:structured-macro>`. Source: [Confluence pages v2](https://developer.atlassian.com/cloud/confluence/rest/v2/api-group-page/). | Test parser in `GD-06` against a real Confluence Cloud page created via the native editor (including `//` date lozenges and bold headers). |
| **Jira `createmeta` paginated endpoints (`/issuetypes` and `/issuetypes/{issueTypeId}`)** | **VERIFIED** | Verified current Jira Cloud v3 endpoints replacing deprecated global `/createmeta`. Support `startAt`/`maxResults` pagination and return field `required` flags. Source: [Jira issues API](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issues/). | Test against both a standard project (only summary required) and a project with an extra required custom field in `GD-08`. |
| **Jira `POST /rest/api/3/issue` idempotency & JQL search consistency** | **VERIFIED** *(constraints contradict Gate 2)* | Jira `POST /rest/api/3/issue` has **NO native `Idempotency-Key`**; retries create duplicates. JQL search (`/rest/api/3/search/jql`) queries an **eventually consistent** search index (lag of seconds). Sources: [Jira issues API](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issues/), [Jira issue search](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issue-search/). | Do not rely on JQL empty results to auto-retry; use app-side KVS reservation + human reconciliation (Section 4.E). |
| **Standard KVS `kvs.set(..., { keyPolicy: 'FAIL_IF_EXISTS' })` for atomic first-writer reservation** | **VERIFIED** | Supported on `@forge/kvs` for atomic existence-checked creation (default is `OVERRIDE`). Source: [Forge KVS API](https://developer.atlassian.com/platform/forge/storage-reference/kvs-api/). | Verify concurrent double-click race behavior in `GD-02`/`GD-10` without TTL on the reservation key. |
| **Standard KVS conditional generation transitions / `.check()` / deletion-guarded writes** | **INCORRECT** *(as planned on standard KVS)* | Standard KVS `kvs.set()` only supports `OVERRIDE` / `FAIL_IF_EXISTS`; standard KVS `kvs.transact()` only supports unconditional `.set()`/`.delete()` (max 25 ops, 4 MB). Attribute-based `.check()` and `FilterConditions` require **Custom Entity Store** (`app.storage.entities`, max 20 entities). Sources: [Forge KVS API](https://developer.atlassian.com/platform/forge/storage-reference/kvs-api/), [Forge storage limits](https://developer.atlassian.com/platform/forge/limits-storage/). | Drop multi-generation CAS on standard KVS (recommended), OR explicitly add `app.storage.entities` to `manifest.yml` in `GD-02`. |
| **Forge KVS TTL combined with `keyPolicy: 'FAIL_IF_EXISTS'` for locks/quotas/30-day closed reservations** | **INCORRECT** | KVS TTL sweeps **asynchronously (up to 48 hours)**, and unswept expired keys **still block `FAIL_IF_EXISTS`**. Source: [Forge KVS API](https://developer.atlassian.com/platform/forge/storage-reference/kvs-api/). | Never attach `ttl` to keys checked with `FAIL_IF_EXISTS`. Use explicit timestamps (`startedAt`, `closedAt`, `expiresAt`) + explicit `kvs.delete()` for reservations; keep `ttl` only on non-locked 7-day run/attempt payloads alongside read-side expiry checks. |
| **Forge KVS value size (240 KiB) & throughput limits (1,000 RPS; 4,000 reads/writes per min in 10 KiB chunks)** | **VERIFIED** | Verified: max 240 KiB raw value (128 KiB Secret Store), max 500-char key, 4 MB transaction payload. Source: [Forge storage limits](https://developer.atlassian.com/platform/forge/limits-storage/). | Store one `Attempt` per key (`<= 24 KiB`) and use prefix keys for run history instead of one growing array key. |
| **Forge UI resolver timeout (25s) vs Async Event consumer timeout (55s default, up to 900s via `timeoutSeconds`)** | **VERIFIED** *(tight for `createIssue`)* | Standard UI resolvers have a **25-second** hard timeout (not 55s); async event consumers and `scheduledTrigger` default to 55s and extend up to 900s (single outbound fetch max 180s). Source: [Forge invocation limits](https://developer.atlassian.com/platform/forge/limits-invocation/). | Keep `createIssue` fast (`<10s` typical) by parallelizing `mypermissions` + Confluence read and avoiding full `createmeta` re-pagination on final click. |
| **`@forge/events` v2 queue limits & at-least-once delivery** | **VERIFIED** | Max 50 events/push, 500 events/min/install, 200 KB batch (100 KB/event when consumer `timeoutSeconds > 55`), at-least-once delivery with exponential backoff retries; supports per-install `concurrency: { key, limit }`. Source: [Forge Async Events API](https://developer.atlassian.com/platform/forge/runtime-reference/async-events-api/). | Moot if `GD-12` is deferred. If built later, claim attempt key before OpenAI call and swallow post-dispatch errors into `FAILED` state to stop automatic billable retries. |
| **Manifest `permissions.external.fetch.backend` using `https://api.openai.com`** | **INCORRECT** | Forge `permissions.external.fetch.backend` requires **domain names without `https://` scheme** (`- 'api.openai.com'` or `- address: api.openai.com`). Full `https://` URLs are for `remotes.baseUrl`. Source: [Forge permissions](https://developer.atlassian.com/platform/forge/manifest-reference/permissions/). | Omit external fetch completely if `GD-12` is deferred; otherwise change to bare `'api.openai.com'`. |
| **`forge variables set --encrypt` requires redeploy** | **VERIFIED** | Setting or updating encrypted Forge environment variables requires `forge deploy` for changes to take effect in the target environment. Source: [Forge variables CLI](https://developer.atlassian.com/platform/forge/cli-reference/variables-set/). | Moot if `GD-12` is deferred; include in runbook if ever enabled. |
| **Custom UI external link opening via `@forge/bridge` `router.open()`** | **VERIFIED** | `router.open(url)` opens links in a new tab (with host confirmation for external URLs; seamless for relative Jira issue URLs `/browse/KEY-1`). Source: [Custom UI Bridge router](https://developer.atlassian.com/platform/forge/apis-reference/ui-api-bridge/router/). | Use relative `/browse/${issueKey}` for Jira issues and `https:`-validated `router.open()` for citations. |
| **OpenAI Responses API + `gpt-5.4-mini-2026-03-17` + `web_search` + `store: false` + `url_citation`** | **VERIFIED** *(with cost & retention caveats)* | Endpoint, model (`$0.75/1M` in, `$4.50/1M` out), `web_search` (`$10/1k` calls + search-content input tokens), `user_location.approximate`, `tool_choice: 'required'`, `max_tool_calls`, `url_citation` annotations verified. `store: false` does **not** disable 30-day abuse-monitoring logs without enterprise ZDR. Sources: [OpenAI web search](https://developers.openai.com/api/docs/guides/tools-web-search/), [OpenAI gpt-5.4-mini](https://developers.openai.com/api/docs/models/gpt-5.4-mini), [OpenAI Responses create](https://developers.openai.com/api/reference/resources/responses/methods/create), [OpenAI data controls](https://developers.openai.com/api/docs/guides/your-data/). | Moot if `GD-12` is deferred. If ever enabled, run 1 real API smoke test to verify actual billing & citation formatting before demoing. |
| **Provisioned dev site (`forge site provision` & `forge install --demo-site`)** | **VERIFIED** *(from Codegeist resources)* | Explicitly documented in `hackathon resources.pdf` (p. 1–2): 1 active pre-configured site per developer (Jira, Confluence, JSM, Rovo), valid 90 days. Note: second builder or second account needed for external clean-site rehearsal (`GD-18`). Source: `hackathon resources.pdf` (p. 1–2), [Forge getting started](https://developer.atlassian.com/platform/forge/getting-started/). | Provision immediately in `GD-02`; confirm 2nd admin account + 2nd site for `GD-18` clean-install rehearsal. |

---

## 8. Revised delivery strategy

### Recommended Target: Scenario 2 (Reduced, Competition-Ready Scope — ~37.5 Builder-Hours)

#### Critical Path & Dependencies

```text
[Hour 0–1.5] Joint Contract Freeze (src/shared/contracts.ts + Scenario 2 scope lock)
      |
      +---> Builder A (Parallel, Mock-Backed -> Wired)             +---> Builder B (Critical Path — Forge Real Site)
      |     GD-01: Domain mentions + decision + 40+ Vitest cases   |     GD-02: Forge create + Jira/Confluence compat spike
      |       |                                                    |       |
      |     GD-03/05: Product setup + Check + Sample/Import +      |     GD-04: Scoped KVS store (prefix index + authz)
      |               Counts & click-to-quote UI                   |       |
      |       |                                                    |     GD-06: Confluence v2 XHTML table parser + version/hash
      |     GD-07/09: 3-step Guided Review + Editable Brief UI     |       |
      |       |                                                    |     GD-08/10: Jira createmeta + ADF + FAIL_IF_EXISTS +
      |       +====================[ INTEGRATION GATE ]============+                 simple UNKNOWN recovery
      |                                    |
      |                   GD-11/13: History + Review update (COVERED) +
      |                             Run again + Delete + 360px/keyboard a11y
      |                                    |
      |                   GD-14/15: End-to-end failure/security tests +
      |                             2-builder paired comparison (Runner X / Desk Eight)
      |                                    |
      |                   GD-16: Prod deploy + Developer Console external Sharing link
      |                                    |
      |                   GD-18 (B) + GD-17 (A): Clean 2nd-site rehearsal (admin + member)
      |                                          & <5m English YouTube demo + Devpost draft
      |                                    |
      |                   GD-20 (B) -> GD-19 (A): Final external verification -> Submit <= Tue 18:00 WIB
```

#### Two-Builder Realistic Work Allocation (19 Dec Evening – 22 Dec 18:00 WIB)

| Window (WIB) | Builder A (Domain, UI, Demo) | Est. | Builder B (Forge, KVS, Confluence, Jira, Release) | Est. | Mandatory Checkpoint / Gate |
| --- | --- | :---: | --- | :---: | --- |
| **Sat 19 Dec**<br>20:30–23:00 | **Joint (1h):** Freeze `src/shared/contracts.ts` & Scenario 2 scope.<br>**GD-01 (1.5h):** Implement `mentions.ts`, `decision.ts`, `schema.ts` + Vitest suite (29 §26 cases + `CE-1`–`CE-8`). | 2.5h | **Joint (1h):** Freeze `src/shared/contracts.ts`.<br>**GD-02 (1.5h):** `forge create`, `nodejs24.x`, `app.compatibility` (`jira: true`, `confluence: false`), deploy & verify `jira:projectPage`, `req.context`, `mypermissions`, and `requestConfluence` on dev site. | 2.5h | **Gate 0 (Sat 23:00):** Domain tests green (`npm test`); Forge project page loads for ordinary user & calls Jira + Confluence `asUser()`. |
| **Sun 20 Dec**<br>Morning (4h) | **GD-03 + GD-05 (4h):** Product profile form (URL or ID parsing), Check view, Sample (`Runner X`), JSON + Card Import (with `Desk Eight` sample helper & template copy), Counts + click-to-quote drawer against typed mock bridge. | 4.0h | **GD-04 (2h):** KVS storage (`products`, prefix-indexed `runs`, per-attempt keys, 7-day read expiry, `accountId` + `projectId` authz).<br>**GD-06 (2h):** Confluence v2 `pages/{id}?body-format=storage` XHTML parser (`<time>`, `<p>`, `&nbsp;`, status, version/factHash). | 4.0h | **Gate 1 (Sun 13:00):** Real Confluence table read + version hash works on dev site; UI Sample & Import work locally. |
| **Sun 20 Dec**<br>Afternoon (4h) | **GD-07 + GD-09 (4h):** 3-step Guided Review (with pinned Step 3 approved fact, Step 1 `Insufficient`/`Unsure`, Step 3 paste/date/override reason) + Editable Brief Preview (`Verified fact` read-only, draft FAQ editable, audience consent). | 4.0h | **GD-08 (1.5h):** `createmeta` non-subtask type + required-field check + server-side ADF brief generator.<br>**GD-10 (2.5h):** `FAIL_IF_EXISTS` reservation (no TTL), stale-version recheck, `POST /rest/api/3/issue`, copyable manual brief fallback, simple `UNKNOWN` link/60s-unlock reconciliation. | 4.0h | **Gate 2 (Sun 18:00):** **End-to-end vertical slice** on dev site: Sample/Import -> real Confluence read -> Guided Review -> 1 real Jira issue + duplicate click blocked + `DRAFT` version change blocks handoff. |
| **Mon 21 Dec**<br>Morning (3.5h) | **GD-11 (2h):** History list, `Review update` -> `COVERED`, `Run again` (comparable vs `Different conditions`), `deleteRun`.<br>**GD-13 (1.5h):** Keyboard stepper/focus, `aria-live`, 360px stacking, clear non-issue & failure cards. | 3.5h | **Integration & Hardening (3.5h):** Wire remaining resolvers, verify `A09` (forged projectId, cross-user 403, revoked Confluence/Jira access), `A10` (double-click, unsupported required field manual brief, `UNKNOWN` recovery), `A13` (delete + 7-day expiry). | 3.5h | **Gate 3 — HARD FEATURE FREEZE (Mon 12:30):** Zero new features after this point. Only bug fixes blocking `A01`–`A13`. |
| **Mon 21 Dec**<br>Afternoon (4h) | **GD-15 (1.5h):** Paired comparison (`Runner X` & `Desk Eight`) + log real timings.<br>**GD-17 (2.5h):** Record & edit <5m English YouTube demo on production release candidate; draft Devpost text & Judge Guide. | 4.0h | **GD-16 (1.5h):** `forge lint`, `forge deploy -e production`, enable Developer Console external **Sharing** link.<br>**GD-18 (2.5h):** Rehearse full Judge Guide on a **2nd clean Atlassian site** using a **2nd account** (admin + ordinary member). Fix any clean-install blockers. | 4.0h | **Gate 4 (Mon 18:00):** Clean 2nd-site install verified; production RC frozen; YouTube demo uploaded (public). |
| **Tue 22 Dec**<br>Morning–16:30 | **GD-19 (1.5h):** Polish Devpost fields, screenshots (no 3rd-party trademarks), setup guide, verify all links incognito, submit after GD-20 sign-off. | 1.5h | **GD-20 (1.5h):** Independent audit of external install link, public YouTube video, A01–A13 evidence log, and zero unshipped claims -> issue written Go/No-Go. | 1.5h | **Gate 5 — SUBMISSION (Tue <= 18:00 WIB):** Submitted with 9-hour safety buffer before official Wed 03:00 WIB deadline. |
| **TOTAL** | **Builder A:** | **19.5h** | **Builder B:** | **18.0h** | **Combined: 37.5 builder-hours** (fits inside 36–48h capacity!) |

#### Recommended Scope Reductions (Explicitly Documented, Zero Silent Cuts)
1. **Defer `GD-12` (OpenAI Live API, `@forge/events` queue, quotas, PII regex, consent modal, polling):** Explicitly marked *Deferred to post-hackathon roadmap* in release notes and Devpost; remove all Live claims from video and Judge Guide.
2. **Remove Gate 1/2 over-engineering:**
   - Drop multi-generation Custom Entity Store CAS transitions -> use standard KVS `FAIL_IF_EXISTS` (no TTL).
   - Drop manual-handoff scope locking (`uc2a`) -> show clean copyable manual brief without locking.
   - Drop project-admin-only reconciliation (`p1b`) -> allow any `BROWSE_PROJECTS` + `CREATE_ISSUES` user with verified Jira lookup or 60s cooldown + confirmation.
   - Drop 10-session cross-project midnight-UTC load rehearsal (`GD-14`) -> focus on real functional, authz (`A09`), double-click/timeout (`A10`), and clean-install (`A13`) tests.
   - Drop `scheduledTrigger` residual cleanup -> use KVS native `ttl` (7 days) on run/attempt records + read-side `expiresAt` check.
   - Drop phantom per-`requirementId` review decomposition -> keep single `fit` + `fitReason` per PRD §13/§25.
3. **Keep P1 deferred:** Jira issue hints (`POST /rest/api/3/search/jql`) and Rovo agent (`rovo:agent`) stay strictly out of scope.

#### Contingency Plan (If Hit by a Major Platform Blocker on Sun 20 Dec)
- **Trigger:** If by **Sun 20 Dec 16:00 WIB**, cross-product Confluence installation via Sharing link still fails or `GD-08/10` is >4 hours behind:
  1. **Activate Scenario 3 (Minimum Credible Demo — ~24h):** Drop card-by-card manual import (keep JSON upload/paste + 1-click sample loaders), drop `Run again` linked comparison UI (keep `Review update` -> `COVERED` + fresh standalone checks), and simplify `createmeta` to first-page non-subtask types + manual copyable brief.
  2. **If Confluence Sharing link forces dual-install UX:** Document the exact 2-step Jira + Confluence install screenshots in the Judge Guide and still keep Sample + Import counting fully working when Confluence is unconnected.
  3. **If still incomplete by Tue 22 Dec 16:00 WIB:** Use the 9-hour buffer (until Wed 23 Dec 03:00 WIB) strictly for fixing clean-install or video blockers—never for adding features. If clean external install does not work, **do not fabricate claims; withhold release or submit only what genuinely works on a clean site.**

---

## 9. Proposed implementation plan amendments

*(Kept strictly inside this review report; `docs/plans/geo-discovery-p0.md` was NOT modified.)*

### Amendment 1 — Replace Scope, Schedule & Live Deferral (`docs/plans/geo-discovery-p0.md`, lines 13–24 and 51–66)

```diff
-A and B first record evidence and remaining hours. Target an internal demonstration on 20 December at 18:00 WIB, conditional on available capacity. The demo alone cannot clear release. Require GD-17, GD-18 and GD-20 before GD-19 submission.
+As of 19 December 2026 (0% implemented, ~36–48 combined builder-hours remaining before the 22 December 18:00 WIB internal freeze), this build adopts Scenario 2 (Reduced, Competition-Ready Scope: ~37.5 builder-hours):
+- GD-12 (OpenAI Live API, @forge/events async queue, quotas, and external egress) is EXPLICITLY DEFERRED to post-hackathon roadmap. Remove all Live claims from the video, Judge Guide, and Devpost description.
+- Target vertical-slice integration (Sample/Import -> live Confluence read -> 3-step Guided Review -> safe Jira creation) by Sun 20 December 18:00 WIB.
+- Hard feature freeze on Mon 21 December 12:30 WIB. Require clean 2nd-site verification (GD-18), <5m video (GD-17), and independent audit (GD-20) before authorized GD-19 submission.
```

### Amendment 2 — Reconcile Decision Hierarchy Precedence & Review Input Validation (`docs/plans/geo-discovery-p0.md`, lines 25–43 and 77–81)

```diff
-| Conflicting facts or contradictory public text | CONFLICT |
-| Missing fact, wrong market, unapproved, expired or changed source | VERIFY_FACT |
-| Any requirement fails | NOT_FIT |
-| Insufficient relevant misses, uncertain fit or incomplete page review | REVIEW |
-| Equivalent information present | COVERED |
-| All checks pass and the fact is missing | READY |
+| Multiple conflicting valid active Confluence facts (same key/market/topic, PUBLIC_OK, unexpired) | CONFLICT |
+| Missing fact, wrong market, unapproved (DRAFT), expired, malformed table, or changed source version | VERIFY_FACT |
+| Public page text explicitly contradicts the verified active fact (coverage = CONFLICTING) | CONFLICT |
+| Any buyer requirement fails (fit = NO; does NOT require Step 3 page text) | NOT_FIT |
+| Insufficient/unsure relevant misses, uncertain fit, or incomplete Step 3 page review | REVIEW |
+| Equivalent information already stated on reviewed page text (coverage = PRESENT) | COVERED |
+| All checks pass and verified active fact is missing from confirmed page text (coverage = MISSING) | READY |
```

```diff
-- GD-07 version the review payload. Track relevance as unanswered, insufficient, unsure or selected IDs. Store reasons by stable requirement ID plus page verdict.
-- Finalize attempts before evaluating signal. Reject empty requirements, duplicate or foreign IDs and blank page evidence.
+- GD-07 version the review payload (reviewSchemaVersion: 1). Track Step 1 relevance as { status: 'UNANSWERED' | 'SELECTED' | 'INSUFFICIENT' | 'UNSURE', selectedIds: string[] }, Step 2 fit as { fit: 'UNANSWERED' | 'YES' | 'NO' | 'UNSURE', fitReason: string }, and Step 3 page review as { publicText, capturedAt, coverage: 'UNANSWERED' | 'PRESENT' | 'MISSING' | 'CONFLICTING' | 'UNSURE', coverageReason: string }.
+- Allow empty publicText/capturedAt when saving an early Step 1 REVIEW or Step 2 NOT_FIT verdict; require non-empty publicText and capturedAt only when Step 3 coverage is submitted. Reject duplicate or foreign attempt IDs.
+- Pin a compact 1-line read-only "Approved fact" summary card in Step 3 above the pasted page text so reviewers can verify semantic equivalence without tabbing back to Step 2.
```

### Amendment 3 — Align URL Canonicalization, Brief Editing & Storage/Recovery Mechanics (`docs/plans/geo-discovery-p0.md`, lines 49, 82–99, 257–265)

```diff
-Only READY opens the preview. Show the approved source, wording, placement, destination and audience. Before writing, reread permissions and source version. Use the §14 atomic reservation across users. Real imports and Live share one production reservation for the same installation, project, product key, market, canonical page and topic. Keep demos separate. Allow edits to the validated summary and approved wording options only. Construct facts and source references on the server.
+Only READY opens the preview. Show the approved source, placement, destination and audience. Keep Verified fact (verbatim Confluence statement + pageVersion), Observation counts, and Review criteria strictly server-constructed and read-only. Allow sanitized plain-text editing of Summary, Requested edit, and Suggested FAQ draft (clearly labeled as marketer draft wording).
+Canonicalize publicUrl consistently with PRD §05: require HTTPS, strip fragments, forbid credentials and query parameters in P0 (reject URLs containing '?' with an actionable message).
+Share one production handoff key across non-simulated imports (and future Live runs) using scopeHash(projectId, productKey, market, canonicalUrl, topic, isDemo).
```

```diff
-### Approved recovery and concurrency requirements
-- Require a conditional change from the current reservation generation before POST. Block stale workers. Once submission could have started, require confirmed noncreation and termination of the previous attempt before another generation. Exercise a paused worker, late success and competing reconcilers.
-- Only a project administrator with current issue access may reconcile a hold. Check project, scope and permission again before linking, closing or releasing. ...
-- For unsupported fields, reserve the same scope before releasing a manual brief. Hold until reconciled. Race two manual requests and one automatic request.
+### Simplified KVS write integrity and recovery requirements (Standard @forge/kvs)
+- Use flat Forge KVS key `handoff:{projectId}:{scopeHash}` with `keyPolicy: 'FAIL_IF_EXISTS'` and NO TTL (because KVS TTL sweeps asynchronously up to 48 hours and unswept keys still block FAIL_IF_EXISTS).
+- Before POST /rest/api/3/issue: re-verify BROWSE_PROJECTS + CREATE_ISSUES, Confluence page version/factHash, and previewHash; acquire PENDING reservation with `startedAt` and non-sensitive `refToken` embedded in the Jira ADF description.
+- On HTTP 201: update reservation to CREATED with issueId/issueKey. On definite pre-creation 4xx: delete reservation. On timeout/network/5xx ambiguity: mark UNKNOWN (and treat any PENDING older than 60s—exceeding Forge's 25s resolver ceiling—as UNKNOWN).
+- Reconciliation (`reconcileHandoff`): any user with BROWSE_PROJECTS + CREATE_ISSUES may (a) link an existing Jira issueKey verified via GET /rest/api/3/issue/{key} in the same project, or (b) unlock UNKNOWN for retry only after >60s has elapsed since `startedAt` with explicit confirmation that they checked Jira for `refToken`.
+- Unsupported required Jira fields (detected via createmeta): display the reviewed, copyable manual brief WITHOUT creating a reservation or locking scope; optionally let the user link the manually created issue key afterward.
+- Remove the 10-session cross-project midnight-UTC load rehearsal and multi-generation CAS requirement from GD-02/GD-10/GD-14; retain real double-click, stale-version, revoked-permission, timeout-to-UNKNOWN, and 2nd-site clean-install tests.
```

### Amendment 4 — Add Exact Confluence XHTML & Counting Preprocessing Contract (`docs/plans/geo-discovery-p0.md`, new subsection under `Integration boundaries`)

```markdown
### Deterministic parsing & preprocessing contract
- **Confluence storage XHTML (`src/infra/confluence.ts`):** Parse with a non-executing XML/HTML parser (no regex-only stripping, no HTML execution). Extract text nodes, read `datetime` from `<time datetime="YYYY-MM-DD"/>` date lozenges, read `title` from status macros if present, normalize `&nbsp;` and whitespace, locate the 7-column table under the `Product facts` heading (or sole matching table), and return explicit column/row validation errors. Reject pages where `status !== 'current'`.
- **Mention preprocessing (`src/domain/mentions.ts`):** (1) Replace markdown links `[label](url)` with `label`; (2) strip `https?://\S+`, `www\.\S+`, and bare `domain.tld(/\S*)?`; (3) apply Unicode NFKC + lowercase; (4) replace punctuation (`-`, `'`, `/`, etc.) with spaces and collapse whitespace; (5) match bounded complete token sequences; (6) reject aliases shorter than 3 non-space characters or in a short English/Indonesian stopword list.
- **Alias changes on existing runs:** Never mutate a completed `Run` in place; create a new immutable derived `Run` (`parentId`) after re-validating the original question against revised aliases (`INVALID_INPUT` if now leading) and resetting review state.
```

---

## 10. Questions for the project owner

Only questions that materially change architecture, scope, safety, or submission feasibility:

1. **Delivery scope lock for Codegeist 2026 (Decision needed tonight before coding):**
   - **Option 1 (Recommended):** Lock **Scenario 2** immediately — defer OpenAI Live mode (`GD-12`), keep real Jira + Confluence + Sample + JSON/Card Import + Guided Review + Safe Issue Creation + Recheck + Clean 2nd-site Install (~37.5h).
   - **Option 2:** Attempt **Scenario 1** (keep Live OpenAI + async events + quotas), accepting high risk of incomplete testing, missing the 22 Dec 18:00 WIB internal freeze, or billing exposure on the public install link.
   - **Option 3:** Drop directly to **Scenario 3** (Minimum Credible Demo, ~24h) if builder availability over Sun–Tue is below 35 combined hours.
   - **Recommendation:** **Option 1** (with Scenario 3 as an automatic Sun 20 Dec 16:00 WIB fallback).

2. **Storage & write-recovery complexity (`FABLE-002`, `FABLE-003`, `FABLE-007`):**
   - **Option 1 (Recommended):** Stay on standard `@forge/kvs` with `FAIL_IF_EXISTS` (no TTL on locks), revert Gate 2's manual-brief lock (`uc2a`) and admin-only reconciliation (`p1b`), and use the 60s-cooldown + `CREATE_ISSUES` user reconciliation strategy in Section 4.E.
   - **Option 2:** Keep multi-generation conditional transitions and migrate `store.ts` to **Forge Custom Entity Store** (`app.storage.entities` in `manifest.yml`) + admin-only reconciliation, adding ~15–20 hours to Builder B's critical path.
   - **Recommendation:** **Option 1.**

3. **Brief editing policy (`FABLE-007` / Decision 3):**
   - **Option 1 (Recommended):** Keep `Verified fact` (verbatim Confluence `statement` + `pageVersion`), `Observation`, and `Review criteria` immutable & server-built; let marketers freely edit plain-text `Summary`, `Requested edit`, and `Suggested FAQ draft` (matches `PRD.en.md` §09 & §28 video script).
   - **Option 2:** Keep strict `d2a` ("approved wording options only"), requiring either adding a new column/syntax to the Confluence table or removing FAQ editing from the UI and rewriting the §28 video script.
   - **Recommendation:** **Option 1.**

4. **Public URL query parameters (`FABLE-004` / `I-01`):**
   - **Option 1 (Recommended):** Enforce `PRD.en.md` §05 strictly — forbid query parameters (`?`) and credentials on `publicUrl` in P0 (simplest canonicalizer, zero ambiguity for `scopeHash`).
   - **Option 2:** Permit query parameters and define an explicit sorted allowlist/strip-UTM canonicalizer (updating `PRD.en.md` §05).
   - **Recommendation:** **Option 1** for P0.

5. **Clean external test site availability (`GD-18`):**
   - **Option 1 (Recommended):** Confirm tonight that the team already has access to a **second Atlassian account and second Cloud site** (with Jira + Confluence) separate from the app developer's `forge site provision` dev site for `GD-18` clean-install rehearsal.
   - **Option 2:** Provision a second free Atlassian Cloud site under the second builder's account during `GD-02` tonight (since `forge site provision` allows 1 active provisioned site per developer account).
   - **Recommendation:** **Option 2** right inside `GD-02` tonight so both builders have independent sites (Builder B develops on Site 1; Builder A rehearses the external production Sharing link on Site 2!).

---

## 11. Final verdict

### Implementation Readiness Verdict: **CONDITIONAL GO**

Begin implementation **immediately** (tonight, 19 December 2026) **subject to three strict prerequisites**:
1. **Owner sign-off on Scenario 2 + Section 9 Amendments** (defer `GD-12` Live now; drop manual-brief locking, admin-only reconciliation, multi-generation CAS, and 10-session load rehearsal; revert to editable marketer draft wording alongside immutable server-built verified facts; resolve all 10 cross-document contradictions).
2. **Hour-1 joint contract freeze (`src/shared/contracts.ts`)** so Builder A and Builder B build in parallel without integration drift.
3. **Hour 1–3 Forge Day-0 Spike (`GD-02`) passing on a real site** verifying `jira:projectPage`, `app.compatibility` (`jira: required: true`, `confluence: required: false`), `api.asUser().requestConfluence()`, `mypermissions`, `createmeta`, and `FAIL_IF_EXISTS` before any UI polish begins.

*(If the owner insists on keeping the full unreduced post-Gate 2 scope—Live OpenAI + Custom Entity multi-generation CAS + admin reconciliation + 10-session load rehearsal—within the remaining ~70 hours, this verdict converts immediately to **NO-GO**.)*

### Release Readiness Verdict: **NOT READY FOR RELEASE**

Zero application code, tests, Forge deployments, or live integrations exist at commit `52a4779`. Release, external distribution sharing, and Devpost submission remain strictly blocked until:
- All domain tests (29 §26 cases + Confluence XHTML + `CE-1`–`CE-8` + security tests) pass on real repository code.
- End-to-end Forge + Confluence + Jira acceptance cases (`A01`–`A10`, `A12`–`A13`; `A11` explicitly marked deferred with Live disabled) pass with logged evidence.
- Clean installation via the production Developer Console **Sharing** link succeeds on a **second Atlassian site** with both admin and ordinary-member accounts.
- The public English YouTube demo (<5 min, zero unshipped claims, zero third-party trademarks) and Devpost entry pass independent verification (`GD-20`).
