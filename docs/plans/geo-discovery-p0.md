# GEO Discovery P0 implementation plan

## Implementation plan

**Draft for Autoplan.** A product marketer checks one model, market, buyer question and primary fact. The outcome is a justified edit, a request for evidence or closure without work. Measure editorial accuracy first. A low mention count cannot explain why the product was omitted.

### What governs the build

- [English PRD](../../PRD.en.md) §§04–18 governs scope, data handling, decision order and acceptance. §§23–26 contain the backlog, contracts, sample data and expected results.
- [Approved design](../designs/focused-guided-review.md) governs the review interaction. Replace the simultaneous comparison in §01 and source tabs in §11 with three steps. Keep the buyer question, model, market and sample, import or live label visible. Preserve access to original evidence by revisiting a step.
- The [wireframe](../designs/User-main-sketch-20261218-001624.html) illustrates navigation. Add the explicit insufficient evidence and uncertainty choices from the reviewed design. Never infer completion from moving forward.

### Delivery order and ownership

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

Start unanswered. Retain selections when revisiting an unchanged run. Changed inputs require a new run. Recompute on the server in §08 order and show the first applicable reason and next action.

| First matching condition | Outcome |
| --- | --- |
| Invalid or leading question | INVALID_INPUT before a provider call |
| Fewer than three valid answers | NEED_MORE |
| Model in at least half the answers or fewer than two misses | NO_SIGNAL |
| Conflicting facts or contradictory public text | CONFLICT |
| Wrong market, unapproved, expired or changed source | VERIFY_FACT |
| Any requirement fails | NOT_FIT |
| Insufficient relevant misses, uncertain fit or incomplete page review | REVIEW |
| Equivalent information present | COVERED |
| All checks pass and the fact is missing | READY |

### Integration boundaries

Keep validation, matching, decisions and brief construction in shared domain modules. Forge resolvers derive access from trusted context. Apply §13 storage limits and §16 retention. Hide stale evidence on access loss. Only send the reviewed public question, language, country and fixed instructions to the live provider. Keep secrets, pasted content and internal facts in Forge.

Only READY opens the preview. Show the approved source, wording, placement, destination and audience. Before writing, reread permissions and source version. Use the §14 atomic reservation across users. Exercise simultaneous clicks, stale versions and uncertain responses. On an ambiguous write, reconcile with Jira before retrying. Show links only to authorized viewers.

### Validation and schedule

- Reassess the §19 schedule from actual progress. This checkout contains planning artifacts. Forge, Jira, Confluence and live provider behavior still need evidence. Keep P1 work deferred.
- By 20 December 2026, have both builders independently assess the same simulated Runner X counts with three variations. Missing approved local width yields READY, Singapore-only approval yields VERIFY_FACT, and existing equivalent copy yields COVERED. Target six correct decisions without coaching and zero incorrect briefs.
- Run all §26 guard cases and record zero false READY results. Follow §17 with Runner X and Desk Eight in opposite orders. Record setup time, help, decision time and provider wait separately. Each builder should reach sample preview within three minutes.
- Require a real clean install, independent import, version change, denied access and duplicate prevention for the corresponding §18 checks. If Live cannot be verified by 20 December, disable it, document GD-12 as deferred and demonstrate import. Treat simulation, internal usability and live verification as separate results.
- After the hackathon, observe 3–5 marketers reviewing recent work. Measure editor acceptance, rework and time spent maintaining facts.

## Review record

**Pending Autoplan.** Review product scope, UI, developer experience and engineering in order. Challenge the remaining schedule, the cost of maintaining approved facts and whether reviewers lose context between steps.

**External review pending — teammate using Fable 5.2 later.** Review the plan and approved design together. Check §08 precedence, evidence access, duplicate prevention and live claims. Record the reviewed commit, findings and disposition here when available. No external verdict has been received.
