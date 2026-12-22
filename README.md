# Viscover

Viscover is an Atlassian Forge app that counts product mentions in a set of AI answers. A reviewer checks the buyer's requirements against approved facts in Confluence, reviews the relevant product-page text, and previews a Jira brief for the editor.

## Judge quick test

1. Create a disposable Jira software project. As a site admin, open the production installation link in the Codegeist submission and install Viscover for Jira. Connect Viscover to Confluence on the same site to exercise the approved-fact review.
2. Open **Viscover** from the Jira project navigation. Look under **More** if the navigation is compact.
3. Choose **New check → Sample → Load Runner X sample · 5 answers → Check now**. The result should show Runner X in **1/5** simulated answers and four answers that mention a tracked alternative without Runner X. The sample uses a fictional product.
4. To use your own data, select **Answer cards** and paste at least three completed replies to the same buyer question, one per card. Select **Validate cards → Check now**. A prepared batch can also be uploaded through **JSON import**. Both paths run with ordinary Atlassian sign-in. The optional Live provider integration, including Sumopod, is deferred.

## Test the connected workflow

1. In Confluence, publish a page the Jira reviewer can read. Add a heading named **Product facts** and a native table with the following columns and row.

| productKey | market | topic | status | validUntil | statement | terms |
| --- | --- | --- | --- | --- | --- | --- |
| RX42 | ID | Wide fit | PUBLIC_OK | 2027-12-31 | Runner X has a Wide option in EU 42 in Indonesia at IDR 799,000. | wide, extra wide, lebar |

2. In Viscover, open **Products**, edit the Runner X profile, enter the Confluence page URL or numeric ID and save. Open **New check** with the saved profile. Choose **JSON import → Load Runner X simulated batch → Validate JSON → Check now**.
3. In **Compare answers**, mark answers **01** and **04** as recommending relevant alternatives. In **Check fit**, verify the approved Confluence row. Confirm Wide fit, EU 42, availability in Indonesia and a price under IDR 1,000,000. Give a reason for each answer and save the fit review.
4. In **Review page**, paste the old excerpt below. Use December 17, 2026 at 05:10 UTC for the capture time, select **Missing from reviewed text** and save the coverage review.

> Runner X. Road running shoe. EU sizes 39 to 44. IDR 799,000 in Indonesia. Select your size.

5. Open **Brief preview**, choose **Task** and **Suggested FAQ**, then select **Preview Jira brief**. Confirm that the preview shows the approved fact, its Confluence version and the Jira audience. Previewing saves no Jira issue. An authorized reviewer can confirm the handoff in a disposable project.
6. Open **Review new page excerpt**. Paste the old excerpt with the sentence `In Indonesia, Runner X offers a Wide option in EU 42.` appended, enter a later capture time and choose **Present**. Save the recheck. The decision becomes **COVERED** and the original mention count stays **1/5**.

## Release notes

- The Forge resolver uses contract version 1 to connect the Jira project page to user-scoped Confluence reads, private Forge storage and reviewed Jira handoffs. Local practice remains available via Vite.
- The connected candidate requests Jira read and write, Confluence page read and app storage scopes. Handoffs default to disabled. Enable them only after testing conditional storage on Forge and receiving release authorization.
- The shared reservation is keyed by project, product, market, topic, public page and simulation status. Conditional storage transitions protect it across users. An uncertain write stays held for project administrator reconciliation. [Approved safeguards](docs/reviews/autoplan-reconciliation.md)
- The production sharing link was tested on a fresh Jira and Confluence sandbox, including the linked fact and Task preview. The installed production build is the target for the judge steps above. The default source branch contains an earlier development snapshot. [Historical readiness audit](docs/verification/gd20-readiness-report.md)

## Local development

Use Node.js 24. Vite is useful for local practice and runs outside Atlassian Forge.

```powershell
npm ci
npm test
npm run build
npm run dev
npm run preview
forge lint
```

Grouped test scripts are available for targeted runs:

- `npm run test:domain` — mention counting, fact checks, decision order, and `REF-01..29` fixtures
- `npm run test:ui` — input validation, SSR smoke checks, and session state
- `npm run test:integration` — local domain integration, registered resolver flows with mocked Atlassian services, and reservation races
- `npm run test:gd02` — Forge contract, read guards, storage timing, and worker-isolation doubles

## Repository Layout

```text
.
├── src/
│   ├── shared/          # Versioned bridge contracts, validation, and shared helpers
│   ├── domain/          # Pure mention counting, fact checking, and decision rules
│   ├── ui/              # React Custom UI and local practice workflows
│   └── backend/         # Forge resolver, scoped storage, Atlassian adapters, and local test models
├── tests/
│   ├── domain/          # Pure domain & reference-fixture tests
│   ├── ui/              # Input validation, SSR smoke, and session tests
│   ├── integration/     # Local service, parser, reservation, D-Alt, and GD-14 suites
│   ├── gd02/            # GD-02 contract, timing, and concurrency doubles
│   └── fixtures/        # Fictional reference answers and Confluence XML cases
├── docs/
│   ├── plans/           # Active P0 implementation plan and prompt playbook
│   ├── designs/         # Approved guided-review design and wireframe assets
│   ├── reviews/         # Approved amendment register and historical external review
│   ├── handoffs/        # GD-02–GD-04 engineering handoffs and evidence requests
│   └── verification/    # Accessibility, GD-14 matrix, GD-15–18 workbook, and GD-20 audit
├── manifest.yml         # Forge app manifest, Atlassian scopes, and storage entities
├── PRD.en.md            # Authoritative English product requirements
├── README.md            # Project overview and quickstart
└── TODOS.md             # Outstanding follow-up tasks and release gates
```

## Key Documents

| Document | Purpose |
| --- | --- |
| [PRD.en.md](PRD.en.md) | Authoritative English requirements, decision rules (§08), acceptance cases (§18), and backlog (§23). |
| [docs/README.md](docs/README.md) | Categorized index of every file under `docs/`. |
| [docs/plans/geo-discovery-p0.md](docs/plans/geo-discovery-p0.md) | Approved P0 implementation plan, checkpoints, and ownership. |
| [docs/designs/focused-guided-review.md](docs/designs/focused-guided-review.md) | Approved guided-review UX design. |
| [docs/reviews/autoplan-reconciliation.md](docs/reviews/autoplan-reconciliation.md) | Approved amendments A–E, Amendment `D-Alt`, and Scope Exception `S-01`. |
| [docs/verification/gd13-accessibility-report.md](docs/verification/gd13-accessibility-report.md) | `GD-13` / `A12` desktop (`1280×800`), mobile (`360×800`), and keyboard QA report. |
| [docs/verification/gd14-report.md](docs/verification/gd14-report.md) | Integrated `A01–A13` acceptance matrix and local automated suite summary. |
| [docs/verification/gd15-18-local.md](docs/verification/gd15-18-local.md) | `GD-15`–`GD-18` rehearsal runbook, judge guide draft, and `S-01` instructions. |
| [docs/verification/gd20-readiness-report.md](docs/verification/gd20-readiness-report.md) | Independent `GD-20` release readiness audit and open blockers. |
| [TODOS.md](TODOS.md) | Active checklist of completed local work and remaining release gates. |
