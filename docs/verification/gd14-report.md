# GD-14 Integrated Verification & Release Readiness Report

**Date:** 21 December 2026 (WIB)  
**Contract version:** `CONTRACT_VERSION = 1`  
**Candidate state:** Uncommitted local working tree on branch `main` (base commit `30bde40`; **no frozen release commit yet**)  
**Environment:** Windows, Node `v26.15.1`, npm `12.0.1`  
**Schedule reference:** Internal target **22 December 2026 at 18:00 WIB** · official deadline **23 December 2026 at 03:00 WIB** (22 December 12:00 PST) · judging access through **4 February 2027 at 08:00 WIB** (`5 Jan – 3 Feb 2027`).  
**Overall status:** **Local automated checks and `browseros-neo` QA (`GD-13` / `A12`) PASSED; `D-Alt` & `S-01` owner-approved; live wiring, human GD-15 runs, video, and disposable-project GD-18 rehearsal remain OPEN**  
**Deferred scope:** `GD-12` (Live provider integration) and provider-only `A11` remain **DEFERRED**. No provider calls, egress, or billing exist in this build.

> [!IMPORTANT]
> Passing local automated tests and `forge lint` does **not** establish release readiness, live Forge storage atomicity, browser accessibility, or external installability. Production handoffs remain fail-closed (`handoffEnabled: false`).

---

## 1. Executed Commands & Exact Results

| Command | Environment | Result | Details |
| --- | --- | --- | --- |
| `npm test` (includes `posttest` → `npm run test:workflow`) | Windows, Node `v26.15.1`, npm `12.0.1` | **PASS** (`TEST_EXIT=0`) | Passed: `gd01.ts`, `gd02.ts`, `gd02-bridge-contract.ts`, `gd02-integration.ts`, `gd02-real-sdk.ts`, `gd02-review-binding.ts`, `gd02-read-guard.ts`, `gd02-storage-timing.ts`, `gd02-independent-channel.ts`, `gd02-workers.mjs`, `gd03-input.ts`, `gd03-ui.mjs`, `gd04-local.ts`, `mentions.ts`, `facts.ts`, `decision.ts`, `session.ts`, `preview.ts`, `reservations.ts`, `service.ts`, `gd06-adapter.ts`, `gd14-integrated.ts`, `gd10-forge-adapter.ts` (`D-Alt` verified locally via `node tests/integration/gd10-forge-adapter.ts`). Note: Forge/storage/handoff tests use local doubles and mock transport only; live Forge wiring remains disabled. |
| `npm run build` (`tsc --noEmit && tsc -p tsconfig.forge.json && vite build`) | Windows, Node `v26.15.1`, npm `12.0.1` | **PASS** (`BUILD_EXIT=0`) | `dist/index.html` `0.35 kB`, `dist/assets/index-DFgSPWWj.css` `6.46 kB`, `dist/assets/index-C62QJpMZ.js` `220.83 kB` (built in `133ms`). |
| `forge lint --non-interactive --approve MAJOR_VERSION_RULE` | Windows, outside sandbox (Forge CLI reads `%APPDATA%\@forge\cli-nodejs\Config\config.json`) | **PASS** (exit `0`) | `No issues found.` |
| Live browser QA via `browseros-neo` (`http://127.0.0.1:4173/`) | `browseros-neo` (`1280×800`, `360×800`, keyboard-only) | **PASS** | 0 console errors / 0 uncaught page errors; all 8 mobile `360×800` views `scrollWidth === innerWidth === 360`; native `Tab` focus rings (`3px solid`) and `Escape` restore on inline delete verified. Screen readers, high-contrast/forced-colors, 200%–400% zoom, and touch-only devices remain untested. See [gd13-accessibility-report.md](gd13-accessibility-report.md). |

No `git commit`, `git push`, `forge deploy`, `forge install`, Jira issue creation, or external sharing action was executed in this session.

---

## 2. Production Fail-Closed Guardrails

Verified directly in source and automated by [gd14-integrated.ts](../../tests/integration/gd14-integrated.ts):

- [src/backend/index.ts](../../src/backend/index.ts): Registers **`getCapabilities` only**. Does not register `createIssue`, `reserveManualHandoff`, `reconcileHandoff`, or `LocalRunService`.
- [src/backend/capabilities.ts](../../src/backend/capabilities.ts): Returns `canRead: false`, `canCreate: false`, `canReconcile: false`, `confluenceAvailable: false`, `handoffEnabled: false`.
- [manifest.yml](../../manifest.yml): Requests only `read:jira-work`, `read:page:confluence`, and `storage:app`. **No** `write:jira-work` scope and **no** `external.fetch` egress declaration. Compatibility is `jira.required: true`, `confluence.required: false`, runtime `nodejs24.x`.

---

## 3. Acceptance Matrix (`A01–A13`) by Environment

Columns are strictly separated so local doubles are never conflated with browser, live Forge, or clean second-site evidence. Live Forge cells carry forward **only** verified read/metadata/isolated-storage evidence recorded in [gd02-handoff.md](../handoffs/gd02-handoff.md).

| ID | Condition | Local Fixtures / Domain | Local Service Doubles | Local Chrome Browser | Live Forge (`viscover.atlassian.net`) | Clean Second Site |
| --- | --- | --- | --- | --- | --- | --- |
| **A01** | Runner X with five reference answers (`1/5`, `2/5`, `4/5`, `3/5`, 4 misses, `READY`) | **PASS** (`gd01.ts`, `mentions.ts`, `decision.ts`, `gd14-integrated.ts`) | **PASS** (`service.ts`, `session.ts`, `gd14-integrated.ts`) | **PASS (`BrowserOS-neo`)** | **NOT RUN** (only `getCapabilities` registered) | **DEFERRED BY `S-01`** (disposable project pending) |
| **A02** | Alias, capitalization, URL, model `X2`, repetition | **PASS** (`mentions.ts`, `decision.ts`, `gd14-integrated.ts` REF-02..04) | **PASS** (`service.ts`, `session.ts`) | **PASS (`BrowserOS-neo`)** | **NOT RUN** | **DEFERRED BY `S-01`** |
| **A03** | Branded prompt, malformed data, `< 3` valid results (`INVALID_INPUT` / `NEED_MORE`) | **PASS** (`gd03-input.ts`, `decision.ts`, `gd14-integrated.ts`) | **PASS** (`service.ts`, `gd14-integrated.ts`) | **PASS (`BrowserOS-neo`)** | **NOT RUN** | **DEFERRED BY `S-01`** |
| **A04** | High model mentions or single comparator miss (`NO_SIGNAL`) | **PASS** (`decision.ts`, `gd14-integrated.ts`) | **PASS** (`service.ts`, `session.ts`) | **PASS (`BrowserOS-neo`)** | **NOT RUN** | **DEFERRED BY `S-01`** |
| **A05** | Version changed, `DRAFT`, expired, wrong market, missing fact (`VERIFY_FACT`) | **PASS** (`facts.ts`, `decision.ts`, `gd06-adapter.ts`, `gd14-integrated.ts`) | **PASS** (`session.ts`, `service.ts`, `gd14-integrated.ts`) | **PASS (`BrowserOS-neo`)** (source-change matrix) | **PARTIAL READ ONLY** (ordinary user read designated Confluence page via Forge context in GD-02; live version/row checks not wired to app) | **DEFERRED BY `S-01`** |
| **A06** | Price too high, negative answer, unreviewed evidence (`NOT_FIT` / `REVIEW`) | **PASS** (`decision.ts`, `gd14-integrated.ts`) | **PASS** (`session.ts`, `service.ts`) | **PASS (`BrowserOS-neo`)** | **NOT RUN** | **DEFERRED BY `S-01`** |
| **A07** | Equivalent wording or conflicting rows (`COVERED` / `CONFLICT`, handoff disabled) | **PASS** (`facts.ts`, `decision.ts`, `gd06-adapter.ts`, `gd14-integrated.ts`) | **PASS** (`session.ts`, `service.ts`, `gd14-integrated.ts`) | **PASS (`BrowserOS-neo`)** (both handoff buttons disabled) | **NOT RUN** | **DEFERRED BY `S-01`** |
| **A08** | Lamp product, new question, changed answers / evidence | **PASS** (`gd03-input.ts`, `gd01.ts`, `decision.ts`, `gd14-integrated.ts`) | **PASS** (`session.ts`, `service.ts`) | **PASS (`BrowserOS-neo`)** (3-answer `Glow Three`, untrusted URL rejected) | **NOT RUN** | **DEFERRED BY `S-01`** |
| **A09** | Page access revoked, other user's run, forged project | **PASS** (`gd06-adapter.ts` revocation hides evidence) | **PASS** (`gd04-local.ts`, `session.ts`, `service.ts`, `gd14-integrated.ts` cross-user isolation, forged fields, 403 revocation) | **PASS (`BrowserOS-neo`)** (`denied` hides statement) | **PARTIAL** (GD-02 verified trusted project context, admin vs ordinary permissions, and Confluence page access; app CRUD/history isolation not yet registered) | **DEFERRED BY `S-01`** |
| **A10** | Double-click, Jira timeout, unsupported required field | **PASS** (`reservations.ts`, `preview.ts`, `gd14-integrated.ts`, `gd10-forge-adapter.ts` `D-Alt`) | **PASS** (`service.ts`, `gd14-integrated.ts`, `gd10-forge-adapter.ts` 30 s hard ceiling, 5-condition release, `EMPTY_SEARCH` rejected) | **PASS (`BrowserOS-neo`)** (practice `UNKNOWN` + disabled `Check Jira`) | **PENDING LIVE WIRING** (`D-Alt` approved locally; live custom-entity wiring & `write:jira-work` disabled pending separate authorization) | **DEFERRED BY `S-01`** |
| **A11** | Provider quota, failure, redelivery | **DEFERRED** (with `GD-12`) | **DEFERRED** (with `GD-12`) | **DEFERRED** | **DEFERRED** | **DEFERRED** |
| **A12** | Question changed, narrow screen (`360 px`), keyboard nav, rerun | **PASS** (SSR smoke `gd03-ui.mjs`: skip link, landmarks, 3-answer template copy controls, static CSS checks in `gd13-accessibility-report.md`) | **PASS** (`session.ts` invalidation & CE-8 alias derivation) | **PASS (`BrowserOS-neo`)** (8/8 views `360/360`, native `Tab` `3px solid`, `Escape` focus restore, question change clears; screen readers untested) | **NOT RUN** | **DEFERRED BY `S-01`** |
| **A13** | Delete run, late event, outside-team install link | **PASS** (local state rules) | **PASS** (`gd04-local.ts`, `session.ts`, `gd14-integrated.ts` in-flight delete keeps hold, no resurrection, cleanup retry persistence, 7-day read expiry) | **PASS (`BrowserOS-neo`)** (inline delete + announcement) | **NOT RUN** (no live app run deletion or external install link exercised) | **OPEN (`S-01`)** (only `viscover.atlassian.net` exists; disposable-project rehearsal pending; external cold install disclosed as residual risk) |

---

## 4. Detailed Local Automated Coverage Summary

Executed through `npm test` (`TEST_EXIT=0`):

1. **29 Reference Scenarios (`REF-01..REF-29`)**: All 29 scenarios loaded from [reference-scenario-inputs.json](../../tests/fixtures/reference-scenario-inputs.json) executed through `countMentions`, `checkPage`, and `decide` in `tests/domain/decision.ts` and `tests/integration/gd14-integrated.ts`, covering all 9 outcomes (`INVALID_INPUT`, `NEED_MORE`, `NO_SIGNAL`, `CONFLICT`, `VERIFY_FACT`, `NOT_FIT`, `REVIEW`, `COVERED`, `READY`).
2. **`CE-1..CE-8` Clarifications**:
   - `CE-1` (conflicting active rows → `CONFLICT`): `gd06-adapter.ts`, `gd14-integrated.ts`
   - `CE-2` (draft warning alongside active row → `VALID_WITH_DRAFT_WARNING`; requirement fit / review precedence): `gd06-adapter.ts`, `decision.ts`, `gd14-integrated.ts`
   - `CE-3..CE-5` (comparable vs separate samples vs unknown conditions): `decision.ts`, `gd14-integrated.ts`
   - `CE-6` (page verification `Page updated` kept separate from Jira closure): `session.ts`, `gd14-integrated.ts`
   - `CE-7` (refused/truncated answers skipped safely): `mentions.ts`, `gd14-integrated.ts`
   - `CE-8` (immutable alias derivation preserving original run & `expiresAt`, rejecting leading aliases): `mentions.ts`, `session.ts`, `service.ts`, `gd14-integrated.ts`
3. **All 8 Confluence Parser Fixtures (`PARSER-01..PARSER-08`) + Hidden Content**: Loaded from [confluence-cases.json](../../tests/fixtures/confluence-cases.json) (`confluence-product-facts.xml`, `confluence-missing-column.xml`, `confluence-nested-macro.xml`, `confluence-multiple-tables.xml`, `confluence-external-entity.xml`, `confluence-conflicting-rows.xml`, `confluence-wrong-heading.xml`, `confluence-invalid-date.xml`), plus `<td style="display:none">` rejected as `VERIFY_FACT`.
4. **Unsafe & Oversized Inputs**: Rejected JSON batch > 512 KB, answer text > 12,000 chars, page text > 20,000 chars (`REVIEW`), URLs with credentials or query delimiters, brief summary containing `<script>`/secret tokens, forged `userId`/`projectId`/extra fields (`INVALID_INPUT`, `retryLimit: 0`), and `__proto__`/`constructor` prototype-pollution payloads.
5. **Throttling, Timeout & Revocation**: `previewIssue` bounded timeout under hung permissions returns `UNAVAILABLE`; simulated `429` bounded retry helper recovers cleanly after 2 retries; `403`/null Confluence page revocation between preview and confirmation rejects `createIssue` with `ACCESS_DENIED`.
6. **10 Sessions / 2 Projects, Races, Recovery, Expiry & Deletion**:
   - 10 distinct users across 2 projects with strict cross-user `NOT_FOUND` isolation and bounded permission calls (`20` calls across 10 previews).
   - Concurrent manual vs automatic race yields exactly 1 winner per project (`MANUAL_PENDING` in project 1, `UNKNOWN` in project 2).
   - Double-click / retry on `UNKNOWN` returns `WRITE_UNKNOWN` with `retryLimit: 0`.
   - `EMPTY_SEARCH` reconciliation rejected (`INVALID_INPUT`); hidden candidate issue rejected (`INVALID_INPUT`); ordinary-member reconciliation rejected (`ACCESS_DENIED`).
   - Two competing admin reconcilers yield exactly 1 winner.
   - Run deletion during an in-flight write preserves the shared hold and prevents resurrection after late completion.
   - Failed cleanup retry persists (`{ pending: 1 }` → `{ pending: 0 }`).
   - 7-day read expiry hides expired runs; 30-day closed index expiry cleans closed entries.
7. **GD-02 & `D-Alt` Local Suites**: `gd02.ts`, `gd02-bridge-contract.ts`, `gd02-integration.ts`, `gd02-real-sdk.ts`, `gd02-review-binding.ts`, `gd02-read-guard.ts`, `gd02-storage-timing.ts`, `gd02-independent-channel.ts`, `gd02-workers.mjs`, and `gd10-forge-adapter.ts` (`src/backend/gd10/forge-reservation.ts` — Amendment `D-Alt`) all passed using local doubles/mocks. `D-Alt` enforces strict conditional custom-entity transactions, no active TTL, `FORGE_HARD_INVOCATION_CEILING_MS = 30_000`, 5-condition `ADMIN_VERIFIED_NONCREATION` release (`EMPTY_SEARCH` rejected), fail-closed `PENDING` on post-dispatch failure, and 30-day closed retention requiring fresh `evidenceHash` + `reviewHash` to reopen. See [gd02-handoff.md](../handoffs/gd02-handoff.md) for live Forge evidence limits.

---

## 5. Release Blockers & Owners

| Blocker | Affected Gates / IDs | Owner | Required Unblock Action |
| --- | --- | --- | --- |
| **GD-13 browser QA (`1280×800`, `360×800`, keyboard-only)** | `GD-13`, `A12` | Builder A | **Resolved (`PASS` via `browseros-neo`).** Screen readers, forced-colors/high-contrast, 200%–400% zoom, and physical touch-only mobile remain untested. See [gd13-accessibility-report.md](gd13-accessibility-report.md). |
| **Live `D-Alt` wiring, frozen commit & deploy authorization** | `GD-10`, `GD-14`, `GD-16`, `A01–A10`, `A12–A13` | Builder B & Project Owner | Amendment `D-Alt` is approved and locally verified (`tests/integration/gd10-forge-adapter.ts`), superseding the in-flight KVS completion blocker. Still requires explicit authorization for live resolver wiring, `write:jira-work`, `forge deploy -e production`, external sharing, and live Jira writes on a frozen candidate commit. |
| **Two distinct real human participants** | `GD-15` | Builder A (`P1` = Owner / Builder A, `P2` = Fajar; email omitted) | Run [gd15-packets.md](gd15-packets.md) without coaching and record genuine observations in [gd15-observations.csv](gd15-observations.csv) (currently strictly `NOT_RUN`). |
| **Recorded English demo video (< 5 min) with live footage** | `GD-17`, `GD-20` | Builder A | Rehearse on the verified installed candidate, capture missing connected Confluence and live Jira footage, verify captions/audio/rights/redaction, and confirm playback from a separate account. |
| **Disposable-project rehearsal (`S-01`) & residual risk** | `GD-18`, `A13`, `GD-20` | Builder B | Under owner-approved Scope Exception `S-01`, rehearse fresh-project install in a disposable Jira project on `viscover.atlassian.net` with authorized admin and ordinary-member accounts. **Residual risk:** external second-tenant cold install from the outside-team distribution link remains untested. |
| **Final submission approval** | `GD-19` | Representative / Owner | Require `GD-17`, `GD-18` (under `S-01`), and `GD-20` `GO` on the frozen candidate commit, then explicit approval before submitting. |

---

## 6. Related Evidence Files

- [gd02-handoff.md](../handoffs/gd02-handoff.md) — Live Forge read/metadata/isolated-storage evidence and remaining KVS blocker.
- [gd02-platform-evidence-request.md](../handoffs/gd02-platform-evidence-request.md) — Unsent support questions on KVS timeout completion.
- [gd13-accessibility-report.md](gd13-accessibility-report.md) — SSR smoke checks and blocked Chrome DevTools QA.
- [gd15-18-local.md](gd15-18-local.md) — Rehearsal runbook, GD-16 rollback procedure, GD-17 judge guide, and GD-18 blocked status.
- [gd15-packets.md](gd15-packets.md) — Ready-to-facilitate GD-15 participant packets and sealed facilitator key.
- [gd15-observations.csv](gd15-observations.csv) — Empty observation sheet (strictly `NOT_RUN`).
