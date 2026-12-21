# Viscover Documentation Index

Organized index of all planning, design, review, handoff, and verification documents in `docs/`. For product requirements, start with [PRD.en.md](../PRD.en.md); for current task status, see [TODOS.md](../TODOS.md).

> **Source of truth:** `docs/reviews/fable-5-2-external-review.md` is historical review context only. The synchronized [PRD.en.md](../PRD.en.md), [approved P0 plan](plans/geo-discovery-p0.md), and the [Owner Decisions Addendum](reviews/autoplan-reconciliation.md#owner-decisions-addendum-21-december-2026) govern execution.

## Plans (`docs/plans/`)

| File | Description |
| --- | --- |
| [geo-discovery-p0.md](plans/geo-discovery-p0.md) | Approved P0 implementation plan, delivery checkpoints, ownership, and Amendment `D-Alt` / `S-01` summary. |
| [development-prompts.md](plans/development-prompts.md) | Phase-by-phase prompt playbook and common execution rules for Builders A and B. |

## Designs (`docs/designs/`)

| File | Description |
| --- | --- |
| [focused-guided-review.md](designs/focused-guided-review.md) | Approved UX design for the step-by-step guided review flow. |
| [User-main-sketch-20261218-001624.html](designs/User-main-sketch-20261218-001624.html) | Interactive navigation wireframe illustrating the initial screen layout. |
| [User-main-sketch-20261218-001624.png](designs/User-main-sketch-20261218-001624.png) | Static PNG preview of the approved wireframe sketch. |

## Reviews (`docs/reviews/`)

| File | Description |
| --- | --- |
| [autoplan-reconciliation.md](reviews/autoplan-reconciliation.md) | Owner-approved dispositions of amendments A–E plus the 21 December 2026 Addendum (`D-Alt`, `S-01`, `GD-13` QA). |
| [fable-5-2-external-review.md](reviews/fable-5-2-external-review.md) | Historical external review of commit `30bde40` (background context only; superseded by synchronized PRD, plan, and Addendum). |

## Handoffs (`docs/handoffs/`)

| File | Description |
| --- | --- |
| [gd02-handoff.md](handoffs/gd02-handoff.md) | `GD-02` Forge foundation handoff, observed live read/storage evidence, and Amendment `D-Alt` addendum. |
| [gd02-contract-review.md](handoffs/gd02-contract-review.md) | Agreed `CONTRACT_VERSION = 1` bridge interface direction and imported attempt-ID mapping rules. |
| [gd02-live-review.md](handoffs/gd02-live-review.md) | Historical `GD-02` guarded live-test proposal and server-owned policy checklist. |
| [gd02-manifest-proposal.yml](handoffs/gd02-manifest-proposal.yml) | Review-only manifest excerpt from `GD-02` (not the active `manifest.yml`). |
| [gd02-platform-evidence-request.md](handoffs/gd02-platform-evidence-request.md) | Unsent draft support questions regarding Forge KVS completion across function timeouts. |
| [gd03-handoff.md](handoffs/gd03-handoff.md) | `GD-03` input UI, batch JSON / answer card validation, and remaining integration items. |
| [gd04-handoff.md](handoffs/gd04-handoff.md) | `GD-04` local in-memory store preparation, trusted-scope helper, and remaining Forge work. |

## Verification (`docs/verification/`)

| File | Description |
| --- | --- |
| [gd13-accessibility-report.md](verification/gd13-accessibility-report.md) | `GD-13` / `A12` desktop (`1280×800`), mobile (`360×800`), and keyboard verification report (`browseros-neo`). |
| [gd14-report.md](verification/gd14-report.md) | Integrated `A01–A13` acceptance matrix, local automated test results, guardrails, and release blockers. |
| [gd15-18-local.md](verification/gd15-18-local.md) | Rehearsal workbook covering `GD-15` study protocol, `GD-16` runbook, `GD-17` judge guide draft, and `GD-18` (`S-01`). |
| [gd15-packets.md](verification/gd15-packets.md) | `GD-15` participant packets (`R1–R3`, `Shoe`, `Lamp`, `Shoe-B`, `Lamp-B`) and sealed facilitator key. |
| [gd15-observations.csv](verification/gd15-observations.csv) | Empty `GD-15` observation sheet (14/14 rows strictly `NOT_RUN`; no fabricated data). |
| [gd20-readiness-report.md](verification/gd20-readiness-report.md) | Independent `GD-20` release readiness audit (`NO-GO / BLOCKED`) and open release gates. |
