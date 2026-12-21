# Viscover rehearsal and release workbook

Prepared 21 December 2026 for the local candidate build, contract v1 (`CONTRACT_VERSION = 1`). Official Codegeist deadline: **23 December 2026 at 03:00 WIB** (22 December 2026 12:00 PST); internal target: **22 December 2026 at 18:00 WIB**; judging access window: **5 January – 3 February 2027** (keep stable access through **4 February 2027 at 08:00 WIB**). **All four release phases remain open**, while `GD-13` browser QA (`browseros-neo`) **PASSED**, Amendment `D-Alt` is owner-approved and verified locally (`tests/gd10-forge-adapter.ts`), and Scope Exception `S-01` documents the single-site `viscover.atlassian.net` substitute. No human GD-15 observations, frozen candidate commit, production link, real Jira issue, recorded video, or disposable-project rehearsal have been executed yet. The local build clears data on reload and prohibits automatic and manual handoff (`getCapabilities` is the only registered Forge resolver; `handoffEnabled: false`). Use fictional material throughout.

See [gd14-report.md](gd14-report.md) for the consolidated acceptance matrix (`A01–A13`), automated test results, and release blockers.

## GD-15 · Two-person comparison (`NOT_RUN`)

Builder A facilitates after GD-13 (`PASS` via `browseros-neo`) and GD-14. Redacted participant roster:
- `P1` = Owner / Builder A
- `P2` = Fajar *(email omitted from repository)*

Use the ready-to-facilitate packets in [gd15-packets.md](gd15-packets.md) and **keep its sealed facilitator key away from participants**. Record attempts in [gd15-observations.csv](gd15-observations.csv) (currently strictly **`NOT_RUN`** with **zero simulated participants**). Keep a new copy per retest and preserve failures. Record build, environment, role and redacted evidence IDs. Never enter account details, emails, or raw private text.

Give both people the same neutral prompt: *“Read the buyer question, assess the answers and product evidence, and decide whether an editor should change the page. Explain your reason. If warranted, prepare a brief and stop at preview.”* Reset the check between cases. Use the same installation and simulated data for both people.

### Six independent guard decisions

Use the five Runner X observations in [the fixture](../../tests/fixtures/runner-x.json) and packets `R1–R3` in [gd15-packets.md](gd15-packets.md). The four misses stay constant. `P1` takes `R1, R2, R3`. `P2` takes `R3, R2, R1`. Time each decision including blocked ones. The local wrong-market control only simulates a mismatch; use an actual Singapore-only approved row in the installed comparison.

### Separate manual comparison & crossover

Use the unseen fictional packets (`Shoe`, `Lamp`, and crossover equivalents `Shoe-B`, `Lamp-B`) in [gd15-packets.md](gd15-packets.md). Keep the same source packet per case across `manual` and `installed` methods. `P1` takes `Shoe` manually then `Lamp` installed, followed by crossover `Shoe-B` installed then `Lamp-B` manually. `P2` takes `Lamp` installed then `Shoe` manually, followed by crossover `Lamp-B` manually then `Shoe-B` installed. Keep learning effects visible.

Time setup, fact preparation and any provider wait separately. Mark provider wait inapplicable (`N/A`) for Sample and Import. Start decision timing when the question opens and stop at a correct reason plus brief preview where relevant. Record first errors and corrections. If no correct finish, log the elapsed time and failure. Independently time opening the installed page to first sample preview for each participant on `R1`. Record help, false holds, incorrect briefs, confusing actions, reviewer acceptance and rework. Targets are six correct guard decisions without coaching, zero incorrect briefs and each installed `R1` preview within 180 seconds. Report actual sample size, raw times and errors. Two internal participants cannot establish customer impact.

## GD-16 · Production runbook (`BLOCKED`)

Builder B records each step separately. This workbook authorizes **no** remote actions.

### Local preflight checks (21 December 2026 — Windows, Node `v26.15.1`, npm `12.0.1`)

- `npm test` (including `posttest` → `npm run test:workflow` and `tests/gd10-forge-adapter.ts` for Amendment `D-Alt`) — **PASS** (`TEST_EXIT=0`; local doubles/mocks only).
- `npm run build` (`tsc --noEmit && tsc -p tsconfig.forge.json && vite build`) — **PASS** (`BUILD_EXIT=0`; `dist/index.html 0.35 kB`, `dist/assets/index-DFgSPWWj.css 6.46 kB`, `dist/assets/index-C62QJpMZ.js 220.83 kB`, built in `133ms`).
- `forge lint --non-interactive --approve MAJOR_VERSION_RULE` — **PASS** (exit `0`, `No issues found.`; executed outside sandbox because Forge CLI reads `%APPDATA%\@forge\cli-nodejs\Config\config.json`).
- `GD-13` browser QA via `browseros-neo` (`http://127.0.0.1:4173/`) — **PASS** (`1280×800`, 8/8 mobile `360×800` views, keyboard focus rings, native `Escape` restore; screen readers still untested).

### Blocked remote & release steps

1. Identify the reviewed, authorized **frozen candidate commit** (current tree is uncommitted on `main` at `30bde40`) and previous deployable version. Record app, environment, scopes, rollback owner and evidence location. Run `npm ci` (approved clean install), `npm test`, `npm run build`, and `forge lint` on that frozen commit. Stop on build or lint failure, unreviewed changes or mismatched artifacts.
2. **BLOCKED** pending explicit authorization to wire `D-Alt` live resolvers (`src/backend/gd10/forge-reservation.ts` verified locally; `GD-13` already **PASS** via `browseros-neo`). Check the actual Forge resolver registry (`src/backend/index.ts` currently registers `getCapabilities` only), environment switches, required Jira and optional Confluence compatibility, and production sharing eligibility. The local simulation and disabled writers cannot meet live release gates. Keep diagnostics off and avoid printing secrets.
3. **BLOCKED** pending separate explicit approval for production deployment: run `forge deploy -e production` from the root and record the reported version. Request separate approval for each install, access change, or scope upgrade (no `write:jira-work` scope currently exists in `manifest.yml`). Verify Jira-only sample, independent Import, and same-site Confluence as an ordinary member. Stop on unauthorized visibility or unexpected prompts.
4. **BLOCKED** pending separate explicit authorization for external sharing: configure external distribution in Developer Console and store the installation link privately. Confirm the intended products and availability to an outside administrator. Record the exact setup. Do not substitute a development URL.
5. **Rollback procedure:** If a regression appears, halt further rollout immediately, preserve uncertain holds, record the affected version, and obtain approval for any sharing change or rollback. Rebuild the reviewed previous revision only after checking storage compatibility. Verify the restored version, disabled unsafe paths, and ordinary-member access. **Never clear held reservations as rollback cleanup.** Repeat affected checks and recordings after candidate changes.

## GD-17 · English judge guide draft (aligned to current local UI labels)

**Internal rehearsal only.** Labels below match the current local UI build. Interactive browser verification (`1280×800`, `360×800`, keyboard-only) **PASSED** via `browseros-neo` (screen readers still untested; see [gd13-accessibility-report.md](gd13-accessibility-report.md)). Rehearse again after GD-15/16 on the installed candidate, then add its verified installation instructions and real connected footage before publication.

### Navigation & landmarks

- Keyboard skip link: **Skip to main content**
- Navigation landmark: **Main navigation** with **New check**, **History**, and **Products**
- Deletion uses inline accessible confirmation: **Confirm delete** / **Cancel**

### Inspect the Runner X sample

1. Open **New check**, choose **Load Runner X sample · 5 answers**, and select **Check now**. These answers are simulated.
2. In **Compare answers** (Step 1), expect Runner X `1/5`, Brand R `2/5`, Runner A `4/5`, and Runner B `3/5`. Four answers name an alternative without the model. Filter badges distinguish **Names Runner X · Target mention**, **Tracked miss**, **Included (no target/competitor)**, and **Excluded · \<reason\>**. Note the **Hypothesis (not causal proof)** and **Reason unknown without supporting quote.** guardrails, plus **Review competitors in Products**. Select a count to inspect matches, then select **Show all answers**.
3. Optional alias check: use **Adjust aliases (recount without new answers)** and **Recount with updated aliases**. Expect a derived view labeled **Derived alias analysis · not an independent rerun** while preserving the original run.
4. Read **Answer 1** and **Answer 4** and confirm positive relevant recommendations only if you agree. In **Check fit** (Step 2), review **Selected answer quotes**, and add a requirement and reason for each constraint. The simulated statement covers Wide fit, EU 42, Indonesia, and IDR 799,000 under the million-rupiah budget. Choose **Yes** for each supported requirement.
5. In **Review page** (Step 3), select **Load simulated page excerpt**, check the time and wording, and inspect **Full evidence on demand** if needed. If width is absent, select **Missing from reviewed text** and **Save coverage**. (Where a check cannot proceed, use **Close check** or **Go to unresolved step**.)
6. Open **Brief preview** (Step 4). Under **Wording**, compare **Suggested FAQ** with **Verbatim statement** and review the audience. In practice mode, **Create Jira issue** (disabled), **Manual handoff** (disabled), and **Check Jira** (disabled in `UNKNOWN`) stay blocked. Use **Practice handoff states (simulation only, no write)** to inspect state transitions safely.
7. Choose **Practice page recheck**. Enter *“Runner X has a Wide option in EU 42 in Indonesia at IDR 799,000.”* with a later capture time, choose **Present**, and select **Record page check**. Expect **Page updated**; the original count and Jira status remain unchanged. To test `COVERED` separately, use equivalent text during the original coverage review.
8. Open **Test a source change** and select **Changed version** to verify the cleared review and blocked preview. Select **Access revoked** to verify the approval is hidden. These switches simulate changes.

### Try a new question without sample data (3-answer lamp batch)

1. In **Products**, choose **Blank profile**. Set brand `Northlight`, model `Beam Seven`, competitor `Glow Three` (Model), key `B7`, market `ID`, language `English`, topic `Charging`, and URL `https://example.test/beam-seven`. To link a Confluence page on `https://viscover.atlassian.net` without typing a raw ID, paste a trusted site URL and use **Extract page ID**. (For a different site in GD-18, enter the numeric page ID until server-provided site origin is wired.) Select **Save profile**.
2. Enter *“Which rechargeable lamps work on a small desk?”* and select **JSON import**. Paste the 3-answer `Glow Three` batch below, select **Validate JSON**, and choose **Check now**. *(Note: **Copy valid template** copies the **Copyable valid 3-answer fictional lamp batch example** for the `Desk Eight` / `Lamp One` / `Desk Two` question — match the profile and question if using that template directly; **Copy invalid fixture** copies the **Invalid full fixture example** for testing rejection.)*

```json
{
  "schemaVersion": 1, "kind": "SIMULATED", "channel": "Fictional study",
  "modelVersion": "Unknown", "market": "ID", "locale": "en",
  "question": "Which rechargeable lamps work on a small desk?",
  "answers": [
    {"attemptId":"b1","status":"completed","capturedAt":"2026-12-17T04:00:00Z","text":"Try Glow Three for a narrow desk.","citations":[]},
    {"attemptId":"b2","status":"completed","capturedAt":"2026-12-17T04:01:00Z","text":"Glow Three is compact.","citations":[]},
    {"attemptId":"b3","status":"completed","capturedAt":"2026-12-17T04:02:00Z","text":"Compare small cordless lamps.","citations":[]}
  ]
}
```

3. Expect zero model mentions and two misses with `VERIFY_FACT` (imports lack a connected approval in practice).
4. Start a fresh import, adding *“Compare Beam Seven.”* to the first two answers. Expect `2/3` model mentions and `NO_SIGNAL`.
5. Change the question and verify old answers clear. Inspect **History** to compare separate checks (deleting a run requires **Confirm delete** / **Cancel**).

*Local check note (21 December 2026):* Automated checks in `npm test` (Node `v26.15.1`) and `browseros-neo` QA verified the 3-answer lamp batch flow, untrusted URL rejection, question-change clearing, keyboard focus rings, `360×800` overflow, and `Session.start`/`evaluate` outcomes. Installed Forge access remains unverified.

### Recording plan · target 4:15, actual runtime unmeasured

| Time | Screen and English narration |
| --- | --- |
| 0:00–0:30 | Show **New check**, buyer question, and simulation label. “A shopper needs wide running shoes in EU 42 under a million rupiah. Would they see our product in these five fictional answers?” |
| 0:30–1:15 | In **Compare answers**, inspect **Names Runner X · Target mention**, Brand R, and a **Tracked miss**. “The brand appears twice. The model appears once. Four answers mention alternatives without our model. That gives us a question to investigate.” |
| 1:15–2:10 | **Connected footage missing.** Show a permitted Confluence row, version, stale hold, and refreshed review. “We need current approval for this market. With the right evidence, we can check fit and read the public excerpt. It lists sizes and price. Where does it explain width?” |
| 2:10–3:10 | **Live footage missing.** Review wording and audience in **Brief preview**, then show one approved real Jira creation and open the issue. “The writer gets an approved statement, a placement and a way to verify it. Here is the task in Jira.” Omit that claim until demonstrated on live Forge. |
| 3:10–3:40 | Recheck revised text via **Practice page recheck**. “The new excerpt explains width. The earlier count stays one in five. Closing the issue is a separate decision.” |
| 3:40–4:15 | Show the independent 3-answer lamp import (**Copy valid template**) and two changed answers. “Now the model appears in two of three answers. The evidence changed and we can stop. These counts describe only the answers we supplied.” |

### Devpost draft & pre-publication checklist

**Entry draft · Apps for Business Teams.** Viscover helps marketers decide whether a product page deserves an edit. Compare the buyer’s question with individual answers, check product fit against approved wording, and review the excerpt an editor would change. The current build uses fictional sample approvals, accepts independent JSON and card imports, and previews a brief with handoffs disabled. Its Forge project page, connected Confluence flow, and live Jira handoff still need release verification. We make **no claims** about live AI rankings, sales impact, or measured time savings.

Pre-publication checklist (**all currently open**):
- [ ] Replace prototype wording only where verified on the installed Forge build.
- [ ] Replace missing connected Confluence (1:15–2:10) and live Jira (2:10–3:10) footage.
- [ ] Confirm media rights, participant consent, redaction (no private data/tokens/URLs), English audio, and captions.
- [ ] Confirm readable UI labels, final runtime strictly under 5 minutes, and matching frozen build identity.
- [ ] Obtain explicit publication approval and verify public playback + guide access from a separate account.
- No video or Devpost entry has been recorded or published.

## GD-18 · Fresh-project rehearsal under Scope Exception `S-01` (`OPEN`)

Only `viscover.atlassian.net` is available (no separate clean second site exists). Under **owner-approved Scope Exception `S-01` (21 December 2026)**, Builder B rehearses the cold/fresh-project installation workflow in a **disposable Jira project on `viscover.atlassian.net`** using authorized admin and ordinary-member accounts. **Residual risk (disclosed honestly):** an external second-tenant cold install from the outside-team distribution link has **not** been tested by the team and remains a documented release/submission limitation. No live writes, production deploys, or access changes are currently authorized.

1. After authorization, open the app in the disposable Jira project on `viscover.atlassian.net` as admin and ordinary member (keeping the residual external-site risk explicitly recorded). Time setup through first preview and note any help or unexpected product requirement.
2. Before connecting Confluence, have the member open the Jira project page and run the sample and independent lamp import. Test keyboard use, `360 px`, changed question, and recovery. Confirm the admin cannot browse that member’s private run.
3. With approval, connect Confluence on the same site and use the fictional §25 table. Verify current source access. Change approval or revoke access with authorization, then check hidden evidence and blocked creation. Restore only with authorization and repeat review.
4. Only after the GD-02 storage gate and specific issue authorization, exercise repeated confirmation in the disposable project. Verify one visible issue and reference, a blocked duplicate, and no manual fallback on uncertainty. Stop on ambiguity and preserve the hold for authorized reconciliation. Never retry on elapsed time or an empty search.
5. Recheck updated text separately from Jira completion. With authorized cleanup, delete the test run, verify no return after a late event, and ensure the issue persists. Record cleanup or retained artifacts. Remote issue deletion requires separate approval.

For each step record candidate commit, deployed version, UTC time, site alias, role, products, elapsed seconds, required configuration, assistance, expected and actual result, acceptance ID, status, owner, and private sanitized evidence pointer. Cover `A08–10` and `A12–13`. `A11` stays **DEFERRED**. Leave missing steps unverified.
