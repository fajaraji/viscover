# GD-02 guarded live-test review

Historical review proposal. Target: `viscover.atlassian.net`, Viscover Rehearsal. This document records the initial proposed boundaries; its statements about unregistered handlers and unconfigured policy describe the earlier review state. For the current deployment, observed Forge results, diagnostic status and remaining blockers, see [GD-02 handoff](gd02-handoff.md). Handoffs remain disabled.

## Proposed scope and boundaries

The existing development app and installation are to be reused. The review-only manifest proposal adds `read:jira-work`, `read:page:confluence`, and `storage:app`, and the `gd02-experiment` custom entity. It adds no Jira or Confluence write scope or external egress. Confluence remains optional for the product; its test is included only when the connection and read scope are authorized. See [the manifest proposal](gd02-manifest-proposal.yml); it is not the active manifest.

The administrator and ordinary member should each open the project page and run their own permitted read checks. The Confluence check must execute as the designated ordinary user using `asUser`, against only the designated page. Record pass/fail, status and latency, not page content. Jira checks include trusted project context, browse/create permissions and complete paginated creation metadata, without creating an issue. The existing `inspect` function is **not currently protected by the experiment authorization policy**: do not register it until a separate server-side read policy is designed and reviewed, including allowed project, users, page and returned fields. Browser-supplied identities, project or page IDs must not establish authorization.

Storage workers are a different privilege: the candidate authorizes only a single designated administrator account with current browse and administer permissions. Two independently initiated worker invocations therefore must both execute as that administrator; the ordinary builder is not granted storage-worker access. Worker labels do not identify or authenticate people. This tests concurrency between invocations, not authorization for two different accounts.

## Server-owned policy proposal

The existing `loadExperimentPolicy` and `authorizeExperiment` deny by default. For a future, separately approved deployment, provision the following **server-side** values only after establishing the trusted Forge context fields and their formats. `.env.gd02` is a local checklist, not the policy source. Do not expose identifiers or secrets in the UI or logs.

| Configuration | Proposed binding / review requirement |
| --- | --- |
| `GD02_EXPERIMENT_ENABLED` | Absent or `false` until specifically authorized; only `true` enables the candidate. |
| `GD02_CLOUD_ID` | Verified cloud ID of the selected site. |
| `GD02_INSTALL_CONTEXT` | Verified trusted installation context for the selected site. |
| `GD02_INSTALLATION_ID` | Verified installation ID from the platform; do not assume it is the same as install context. |
| `GD02_PROJECT_ID` | Verified numeric ID of Viscover Rehearsal, not merely a browser-supplied project key. |
| `GD02_ENVIRONMENT_ID` | Verified ID of the intended Forge development environment. |
| `GD02_ADMIN_ACCOUNT_ID` | Verified Atlassian account ID for the designated administrator; email alone is not the ID. |
| `GD02_TEST_PREFIX` | Approved isolated prefix beginning `gd02-test-`; use a fresh nonce for each run. |

Every worker request must match these values against server-provided context and current user permissions. The exact presence and shape of the platform context, including installation and environment fields, remain unverified; a missing or mismatched field denies access. Do not weaken this check to make a test pass. Forge environment variables are app/environment scoped, and changes require redeployment to take effect; they are not an immediate kill switch. Define and approve a disable/redeploy and in-flight-worker procedure before enabling.

## Candidate registration and test sequence for later review

1. Establish a trusted mapping from the Forge resolver request to `ExperimentContext`; review it against platform documentation and verify the actual context without disclosing private values. Implement an authorized read-only inspection boundary separately. Keep all endpoints disabled until policy and context are verified.
2. Review registering `gd02WorkerReviewOnly` to `candidateWorker` and wiring the driver through two separately initiated authenticated calls. The current candidate and transport are not registered or connected to the UI. Review request validation, returned data, error handling, and isolation before registration. Bind read checks separately; do not expose `createGd02Handlers().inspect` directly.
3. Following explicit authorization for the exact reviewed change, deployment, installation upgrade, scopes, reads and isolated writes, configure the approved policy and perform the read checks. A policy value or local authorization flag alone is not permission to act.
4. For storage, use a fresh approved-prefix key. Correlate both invocations with distinct platform invocation IDs and verify overlapping execution; two promises, labels or random probe tokens alone do not establish independence. Test exclusive create, conditional transitions, competing reconciliation and conditional deletion. Compare actual error codes and final records with the candidate assumptions; stop on ambiguous results and preserve the record for administrator reconciliation.
5. Investigate interruption and late completion only with an approved design that establishes actual platform termination and controls request ordering. No documented mechanism has yet been established to prove the late-completion ordering; mark this BLOCKED/UNVERIFIED if it cannot be observed. A stale transition issued after deletion is not evidence of an in-flight request completing after interruption.
6. Record sanitized outcomes and timing, the tested key layout, actual conditions, cleanup and remaining evidence gaps. Disable the candidate through the reviewed procedure, accounting for in-flight operations. If atomicity remains unproven, keep affected handoffs disabled and re-estimate with the owners.

The approved release checklist still requires independent clean second-site installation evidence, which is not supplied by the selected single-site GD-02 test. The user's choice of one site remains unchanged.
