# Viscover

Viscover helps product marketers decide whether a product page deserves an edit for a specific buyer question. It compares individual observed answers against approved Confluence product facts and public page excerpts, enforcing deterministic decision gates before previewing a single traceable Jira brief. This build makes no claims about live AI rankings, sales impact, or measured time savings.

## Current Build Boundaries

- **Local P0 verified through `GD-20`** with `CONTRACT_VERSION = 1` (see [gd20-readiness-report.md](docs/verification/gd20-readiness-report.md) for the current `NO-GO / BLOCKED` release verdict and open release items).
- **Live Forge writes are disabled:** [src/backend/index.ts](src/backend/index.ts) registers `getCapabilities` only (`handoffEnabled: false`). [manifest.yml](manifest.yml) requests `read:jira-work`, `read:page:confluence`, and `storage:app` only — no `write:jira-work` scope and no external provider egress.
- **`GD-12` (Live provider) and provider-only `A11` are DEFERRED.** No external AI provider calls, billing, or egress exist in this build.
- **Amendment `D-Alt`:** Owner-approved fail-closed two-phase custom-entity reservation ledger (`src/backend/gd10/forge-reservation.ts`) with strict conditional transactions, no active TTL, a 30 s hard invocation ceiling, and 5-condition administrator reconciliation (`EMPTY_SEARCH` rejected). Verified locally; live wiring and Jira writes remain disabled pending separate authorization. See [autoplan-reconciliation.md](docs/reviews/autoplan-reconciliation.md).
- **Scope Exception `S-01`:** Single-site disposable-project rehearsal substitute on `viscover.atlassian.net` with explicit residual-risk disclosure that an external second-tenant cold install has not been tested. See [autoplan-reconciliation.md](docs/reviews/autoplan-reconciliation.md) and [gd20-readiness-report.md](docs/verification/gd20-readiness-report.md).

## Quickstart

```powershell
npm ci
npm test
npm run build
npm run dev
npm run preview
forge lint --non-interactive --approve MAJOR_VERSION_RULE
```

Grouped test scripts are available for targeted runs:

- `npm run test:domain` — mention counting, fact checks, decision order, and `REF-01..29` fixtures
- `npm run test:ui` — input validation, SSR smoke checks, and session state
- `npm run test:integration` — mock bridge, local store, Confluence parser, previews, reservations, `D-Alt` adapter, and integrated `GD-14` suite
- `npm run test:gd02` — Forge contract, read guards, storage timing, and worker-isolation doubles

## Repository Layout

```text
.
├── src/
│   ├── shared/          # Versioned bridge contracts, validation, and shared helpers
│   ├── domain/          # Pure mention counting, fact checking, and decision rules
│   ├── ui/              # React Custom UI and local practice workflows
│   └── backend/         # Forge entrypoint (getCapabilities only) and isolated local/D-Alt adapters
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
├── manifest.yml         # Forge app manifest (read/storage scopes only)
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
