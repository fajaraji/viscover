# Viscover agent guidance

## Start here

1. Identify the requested task. Check the branch, working tree, existing implementation and any teammate handoff. Preserve unrelated edits. For a focused question or documentation change, stay within that scope.
2. For development, open [the prompt playbook](docs/plans/development-prompts.md). Follow its common instructions and the requested task. If starting from scratch, run **Phase 0 · Kickoff** as a read-only check. If resuming, verify completed work against the checkout and evidence before choosing the next task.
3. Read [PRD.en.md](PRD.en.md) before product or architecture decisions. For each GD task, check §23 for prerequisites and completion criteria, §18 for acceptance cases and the referenced sections for details.
4. Use the [approved P0 plan](docs/plans/geo-discovery-p0.md) and [approved amendments A–E](docs/reviews/autoplan-reconciliation.md) alongside the PRD. Use the [guided review design](docs/designs/focused-guided-review.md) for UX and [TODOS.md](TODOS.md) for outstanding work. The playbook sequences execution. The original Fable review and earlier sketches are historical context. Follow the approved dispositions, including partial acceptances and rejections.
5. If a decision is missing or the approved sources conflict, explain the impact and ask the user a concise question with numbered options and a recommendation. Wait for the answer before proceeding with dependent work. Continue independent work within scope. Keep approved changes synchronized across affected documents.

## Use gstack proportionately

Use the relevant installed gstack skill and read its instructions. Skill names may have a `gstack-` prefix. Use available local tools or browsers when a skill or its tooling is unavailable. Report any verification gaps.

| When | Skill |
| --- | --- |
| Explore a new problem or materially changed user need | `office-hours` |
| Resolve a technical design question | `plan-eng-review` |
| Revisit the overall plan when requested | `autoplan` |
| Review implementation changes against the task and tests | `review` |
| Verify browser flows, accessibility and recovery | `qa` |

The current P0 decisions are approved. Proceed directly to the requested work when prerequisites are met. Avoid repeating discovery or full planning for routine tasks. A skill never grants permission to ship.

## Build the approved P0

- Builder A owns shared contracts, domain logic, UI, pure parser fixtures and the mock bridge. Builder B owns Forge setup, trusted context, integrations, storage and access. Coordinate shared files before parallel edits. Solo developers can follow the playbook row by row.
- Start GD-01 and GD-02 in parallel when possible. Agree on the versioned `src/shared/contracts.ts` before GD-03/04. Prove real Forge capabilities before UI polish. Keep affected handoffs disabled until two-worker tests establish safe conditional storage transitions.
- Support clearly labeled simulated Sample data and independent JSON and card Import. Defer GD-12, provider-only A11 and P1. Keep provider calls, egress and billing out of this build.
- Follow PRD §§08–09 and 14–16. Recompute decisions and permissions on the server. Hide evidence on access loss. Only READY with current evidence and explicit confirmation can proceed to handoff. Protect approved wording. Preview takes no lock.
- Manual export and automatic creation share one reservation. Keep uncertain writes held for authorized administrator reconciliation. Never retry solely because time passed or Jira search returned nothing. Keep page verification separate from Jira closure.

## Verify and hand off

- Use existing project commands and run task-specific tests and regressions. Record the command, environment, acceptance IDs, result and sanitized evidence. Distinguish fixtures, mocks, browser observations and live integrations. Flag unexecuted checks explicitly.
- At integration and freeze, check all 29 reference cases, CE-1–8, A01–10 and A12–13, security, keyboard use at 360 px, and ten sessions across two projects. Mark provider-only A11 deferred. Follow amendment E for release evidence, including a clean second-site install with admin and ordinary-member access.
- End each requested phase with changed files, contract version, test results, blockers, owner and next eligible prompt. Use the playbook checkpoint after integrating both tracks. Stop at the requested boundary. Report implementation and release readiness separately.
- Require GD-17 and GD-18 evidence before GD-20, then a documented GO before GD-19. A technical GO does not authorize submission.

## Permissions and privacy

Follow the user's instructions and environment permissions. Obtain explicit authorization for commits, pushes, merges, provisioning, access changes, deployments, installations, real test writes, remote deletion, sharing, publication, messages and submission. Respect authorization already given for the specific action and target. Keep secrets out of chat, logs, fixtures and Git. Redact private evidence.
