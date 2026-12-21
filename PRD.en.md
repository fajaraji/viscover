# Viscover

**Product Requirements Document v1.1** · Codegeist 2026 · Apps for Business Teams · 19 December 2026

**Product goal** · Help marketers find product information missing from buyer-facing content, verify the evidence, and create one actionable Jira task for an editor.

**Status** · Approved competition scope after external review. Sample and Import are required. GD-12 and provider-only validation are deferred. Reference results are simulated. Integration and release evidence remains outstanding.

## Reading guide for the team and AI

- **Product** · Sections 01–11 describe users, MVP scope, workflows, and decision rules. Prioritize P0. Follow the evaluation order in section 08.
- **Implementation** · Sections 12–16 and 24 cover architecture, permissions, server operations, and data shapes. Start with GD-01 and GD-02 in section 23.
- **Testing** · Use sections 17–18 and the examples and reference results in sections 25–26. Run a new check when inputs change. Simulated data and demo drafts do not prove that an integration works.
- **Submission** · Sections 19–22 cover the schedule, strategy, requirements, and sources S1–S22. Sections 27–28 are English drafts to adapt to the build that can be tested.

## Contents

- [01 Product decisions](#01-product-decisions)
- [02 Users and why build this](#02-users-and-why-build-this)
- [03 One check, step by step](#03-one-check-step-by-step)
- [04 Hackathon scope](#04-hackathon-scope)
- [05 Product and fact setup](#05-product-and-fact-setup)
- [06 Collecting buyer answers](#06-collecting-buyer-answers)
- [07 Counting mentions](#07-counting-mentions)
- [08 When to propose a change?](#08-when-to-propose-a-change)
- [09 The copywriter brief](#09-the-copywriter-brief)
- [10 After the page is updated](#10-after-the-page-is-updated)
- [11 Screens, navigation, and failure states](#11-screens-navigation-and-failure-states)
- [12 App architecture](#12-app-architecture)
- [13 Data and operations contract](#13-data-and-operations-contract)
- [14 Atlassian integration](#14-atlassian-integration)
- [15 Live API testing](#15-live-api-testing)
- [16 Security and privacy](#16-security-and-privacy)
- [17 Validation without enterprise access](#17-validation-without-enterprise-access)
- [18 Acceptance matrix](#18-acceptance-matrix)
- [19 Two-builder work plan](#19-two-builder-work-plan)
- [20 Judging and video strategy](#20-judging-and-video-strategy)
- [21 Submission checklist](#21-submission-checklist)
- [22 References and evidence trail](#22-references-and-evidence-trail)
- [23 Implementation backlog](#23-implementation-backlog)
- [24 Implementation notes](#24-implementation-notes)
- [25 Simulated data and Confluence table](#25-simulated-data-and-confluence-table)
- [26 Test cases and results log](#26-test-cases-and-results-log)
- [27 Judge guide draft](#27-judge-guide-draft)
- [28 Video script and Devpost description](#28-video-script-and-devpost-description)

## 01 Product decisions

**Viscover helps marketing teams identify products that fit buyers’ needs but rarely appear in AI answers, then shows which information on the website may need clarification.**

### The problem we will solve

Someone asks, “What running shoes for wide feet come in size 42 for under IDR 1,000,000?” Several AI answers mention other shoes. Runner X has a Wide option in size 42 for IDR 799,000. The product team knows this. On the store page, buyers see only sizes and price.

Before asking a copywriter to work, a marketer needs to answer three questions. Does our product really fit? Do other products appear when ours is missed? Is important information missing from the page and approved for publication?

### What users should get

| When they open the app | When they finish |
| --- | --- |
| They have one product and one buyer question. | They know how many answers mention the model, brand, and each competitor. |
| They do not know what is worth fixing. | They inspect one source per step and keep the approved fact in view during page review. |
| They need to involve another team. | They can hand off one specific proposal to Jira, request clarification, or close the check without creating work. |

### Codegeist track

Choose **Apps for Business Teams**. Marketing leads, the product team approves facts in Confluence, and a copywriter makes changes through Jira. Forge runs the check, stores limited results, and connects the workflow. [S1-S3]

> The first benchmark is the accuracy of editorial decisions. Changes in AI mention frequency are observed separately. Sales, lost buyers, and a model’s internal reasoning are unknown.

## 02 Users and why build this

**GEO** stands for *Generative Engine Optimization*. Here, it means helping people who search for products through AI answers find relevant and accurate product information.

### Who benefits most?

| Role | Job to be done | Decision in the workflow |
| --- | --- | --- |
| Product owner or product marketer | Choose a buyer question worth investigating. | Select the product and market, review evidence, and create work. |
| Specification owner | Keep shareable information accurate. | Update facts, validity dates, and publication approval in Confluence. |
| Copywriter or web editor | Write a small change with clear sources. | Review the wording, adapt it to the brand voice, and publish through the team’s process. |

The initial target is a team with several product models and knowledge spread across Jira, Confluence, and its website. Teams already using GEO tools can import answers from those tools. If a team already links approved facts to every page change and has no difficulty with this workflow, our added value may be small.

### What exists and what is still an assumption?

- SkuWatch offers visibility tracking. Peec AI also connects findings to actions. A product that only combines charts and automatic writing would be easy to copy. [S4-S5]
- A GravityKit marketer uses support questions to test AI. This is an example of one team’s practice. We have not interviewed prospective users ourselves. [S6]
- In 15 archived answers to one beginner running-shoe question, ASICS appeared 12 times and the GEL-Contend family 5 times. This is why brand and model counts should be separate. The archived question differs from the Wide simulation. [S7]

> We will test whether connecting findings to publishable facts can also stop incorrect proposals. Value for mature teams must be proven through work time and decision quality.

## 03 One check, step by step

**Fictional example.** Rani manages shoe marketing in Indonesia. She wants to know whether the Runner X page answers the needs of people with wide feet. A product profile was set up in advance.

### What Rani sees

1. In a Jira project, she opens **Viscover**. She selects **Runner X** and enters a buyer question without naming a brand.
2. She selects **Check now**. In this example, the app uses five simulated answers for that question. The **Sample · 5 simulated answers** label remains visible.
3. She sees Runner X in 1 of 5 answers and Runner A in 4. She opens an answer that missed Runner X and sees a quote about a wide shoe shape.
4. In **Review evidence**, Rani sees facts from the product team. The Wide option, EU 42 size, price, and market all fit. She checks the page text and confirms it does not explain width.
5. The app suggests one change: add the width options beside the size selector. Rani reviews the source and proposed wording, then creates one Jira task for the editor.
6. After the editor publishes the change, Rani enters a copy of the latest page text. She can close the information issue even if AI mention frequency is unchanged.

### Evidence that changes the decision

| If Rani finds something else | Correct response |
| --- | --- |
| Wide is available only in another market. | Hold the Indonesia claim. Request evidence that applies to this market. |
| The official price is IDR 1,150,000. | Mark the product as not fitting a question with a limit of IDR 1,000,000. |
| The site already says “available in extra-wide widths.” | Recognize that the information is already present even though the word “Wide” was not found. |

> We can show two separately observed facts: the model is rarely mentioned in the sample, and the page does not explain a relevant fact. We do not know whether the latter causes the former.

## 04 Hackathon scope

**P0** is required for the planned version. Build **P1** only after the main workflow passes testing. If time runs short, reduce scope openly and update the demo description.

| Priority | Capability | Agreed scope |
| --- | --- | --- |
| P0 | Jira page and profiles | One product, one market, one question, and one primary fact per check. Multiple profiles can be saved. |
| P0 | Answer sources | Editable simulated sample and independent JSON or card import. |
| P0 | Comparison | Count the model, brand, and up to five competitors. Show answers and sources. Keep each channel separate. |
| P0 | Evidence | Read one specified Confluence page. Use a URL and public text pasted by the user. Provide sample data without Confluence. |
| P0 | Decisions and work | Human review, pattern-based FAQ suggestion, preview, safe Jira creation, and manual recheck. |
| P0 | Judge readiness | Fresh install, import of another question, changeable results, failure states, English guide, and video. |
| P1 | Additional context | Select up to 10 Jira issues as hints about user needs. Use Rovo only to explain results the user can access. |
| After the competition | Expansion | Gemini and Claude APIs, catalog sync, scheduled monitoring, more languages, and long-term change tracking. |

### Deliberately out of scope

No automatic collection of all store pages, chatbot UI scraping, inventory measurement, buyer redirection, searches of past customers, revenue forecasts, automatic publishing, or bulk article writing. AI does not decide on its own that a claim is safe.

> GD-12 is deferred beyond Codegeist. Omit the provider, queue, key, billing and egress from this build. Keep real Confluence, Jira, recheck, history and clean installation mandatory.

## 05 Product and fact setup

**Once per profile.** The owner selects **Add product**. After saving, the home page only needs the product and question. Provide **Try sample** to skip setup with clearly labeled simulated data.

### Profile form

| Field | Example | Rule |
| --- | --- | --- |
| Brand and model name | Brand R · Runner X | Must be distinct. Use commonly known names, up to 80 characters each. |
| Aliases | Runner-X, RX Wide | Up to 5 per entity. After normalization, reject an alias shared by two entities. |
| Comparators | Runner A, Runner B | 1–5 models or brands. Label each type and show brand and model counts separately. |
| Market and language | ID, en or id | P0 uses a two-letter country code and English or Indonesian. One combination per check. |
| Product and evidence | RX42, page 12345 | Specify the product key and Confluence page ID on the same site. Choose one fact topic. |
| Public page | https://shop.example/runner-x | HTTPS only. Reject credentials and query delimiters, strip fragments and normalize host and default port. Preserve path differences. Request a stable URL for query-only variants. |

### Source-of-truth contract

Use the **Product facts** table in section 25. Required columns are `productKey`, `market`, `topic`, `status`, `validUntil`, `statement`, and `terms`. Each row must include every condition that will be used, including limitations. **PUBLIC_OK** means the data owner permits the fact to be shared.

P0 relies on the organization’s editorial process. Limit page editing rights to fact owners. The app validates the format and all rows matching the selected key and topic. An approval label in a table does not prove who granted permission.

> When Confluence is not connected, imports can still count mentions. Only labeled simulated examples may bypass a real source to generate a sample brief. Do not turn manually entered data into production approval.

## 06 Collecting buyer answers

**Two primary inputs** · Product and Buyer question. **Check now** follows the source shown directly above it. Show language, market, and source before running anything.

| Source | How it works | Handling |
| --- | --- | --- |
| Try sample | Load the question and 5 synthetic answers from section 25. | Run the same calculations on new data. If the question changes, clear the answers and direct the user to import or live testing. |
| Import answers | Paste one answer per card or select a JSON file. Label its origin, time, channel, and market. | Support examples from ChatGPT web, Gemini web, Claude web, or another legitimate export. Mark as **User supplied**. One batch per source. |

### Questions that can be compared

- Length: 10–300 characters. Reject monitored brand, model, and competitor aliases. Offer a neutral replacement example. Avoid names, contact numbers, orders, confidential prices, and internal conversations.
- One batch holds 1–10 answers. All must use the same question, market, language, and channel. Record the model version if known; otherwise show **Unknown**.
- Imported origin is based on the user’s description. Do not claim the attempts are independent. Keep the simulation label on results, exports, and tasks based on sample data.
- A new question or market needs fresh observations. Alias changes create an immutable derived run after validating the original question again. Return INVALID_INPUT if now leading. Preserve the parent, original answers and expiry, reset review and never treat this as a new observation.

> API answers can differ from consumer apps because of context, personalization, model, and search. Do not combine counts across channels or treat five results as five buyers.

## 07 Counting mentions

**Each valid answer contributes at most one count per entity.** Mentions can be positive, neutral, or negative. Users must be able to see the context before deciding what to do.

### Definitions shared by the UI and tests

1. Use completed nonempty observations. Exclude failures, refusals and truncations with reasons. Keep visible Markdown labels, strip destinations, URLs, bare domains and citation metadata.
2. Normalize Unicode NFKC, capitalization, whitespace, and punctuation. Match complete token sequences from an explicit name or alias. **Runner X2** does not match **Runner X**. Do not infer a model name from its brand alone. Count literal brand tokens even within model names. Warn about short or generic aliases with context.
3. For each answer, count whether the target appears, whether the brand is explicitly named, and which competitors appear. Mark a **miss** when at least one competitor appears and the target model does not. Two competitors in one answer still count as one miss.
4. Reject repeated attempt or source observation IDs. For equal text after normalization, require confirmation of distinct observations. Keep independent attempts with matching text. Preserve provenance. Count negative mentions but require human confirmation of positive alternatives for review.

### Reproducible example counts

| ID | Entities named in the simulation | Runner X | Miss |
| --- | --- | --- | --- |
| 01 | Runner A and Runner B | No | Yes |
| 02 | Runner A twice | No | Yes |
| 03 | Brand R Runner X and Runner A | Yes | No |
| 04 | Runner B and Runner A | No | Yes |
| 05 | Runner B and Brand R Runner Y | No | Yes |

**Results** · Runner X 1/5, Brand R 2/5, Runner A 4/5, Runner B 3/5. In 4/5 answers, a competitor is mentioned without Runner X. Select any count to open its contributing answers.

> Keep the accuracy warning visible. These are frequencies in a small sample, not claims about market share, ranking, or recommendation rate.

## 08 When to propose a change?

**Apply the rules from top to bottom.** Stop at the first condition that applies. Also show facts that still need verification. Thresholds are MVP design choices that can be retested.

| Order and condition | Result | User action |
| --- | --- | --- |
| 1 · Question names a monitored entity or input is malformed | INVALID_INPUT | Fix the input. Correct before counting. |
| 2 · Fewer than 3 valid answers | NEED_MORE | Add observations under the same conditions. |
| 3 · Target appears in at least half the answers or fewer than 2 misses | NO_SIGNAL | Show the counts. Stop proposals based on this signal. |
| 4a · Distinct statements in matching active approvals | CONFLICT | Ask the owner to resolve the discrepancy. |
| 5 · Missing valid approval, wrong market, expired, malformed or changed source | VERIFY_FACT | Refresh the source or request a correction. |
| 5b · Page contradicts a verified active statement | CONFLICT | Show the discrepancy and request review. |
| 6 · Any buyer requirement fails | NOT_FIT | Name the unmet requirement. Close without requiring a page excerpt. |
| 7 · Fit is uncertain, quotes do not support it, or page text has not been reviewed | REVIEW | Check requirements, mention context, and page. |
| 8 · The same meaning is already stated | COVERED | Do not propose duplicate copy. |
| 9 · All checks pass and the fact is missing from confirmed text | READY | Open the brief, review it, then choose whether to create a task. |

### Human and app responsibilities

The app highlights phrases from **terms** in answers and public text. In **Possible explanation**, pair a competitor sentence containing a phrase with product evidence. If there is no relevant sentence, show **Reason unknown**. The absence of a keyword does not prove information is missing. Show the quote and **Present / Missing / Conflicting / Unsure** buttons. If a keyword matches but the user selects **Missing**, require a reason.

Only current PUBLIC_OK facts matching product, market and topic through today UTC qualify. Flag inactive drafts alongside a valid approval without using them. Hide protected data and block on access loss. Keep unanswered checks pending. If the model has zero mentions and fewer than two tracked misses, show the comparator count and offer review of the competitor list.

Start unanswered. Confirm two distinct misses positively recommending suitable alternatives. The same competitor may qualify twice. Reviewers confirm the requirements from the question and give a reason per stable requirement ID. Keep uncertainty explicit. Save incomplete work without page evidence. Require nonempty text and capture time when submitting coverage.

## 09 The copywriter brief

**Only READY permits handoff.** Reserve one scope across manual and automated handoffs. Independent submissions outside the app cannot be deduplicated.

### Jira task preview in English

| Section | Example content shown before confirmation |
| --- | --- |
| Summary | [DEMO] Clarify the Wide option on the Runner X size guide |
| Reader question | Which running shoes for wide feet come in EU 42 for under IDR 1,000,000 in Indonesia? |
| Observation | Runner X appeared in 1 of 5 simulated answers. Four mentioned a tracked alternative without Runner X. |
| Verified fact | Runner X has a Wide option in EU 42 in Indonesia at IDR 799,000. Source · Demo product facts, version 3. |
| Requested edit | Explain available widths beside the size selector on https://shop.example/runner-x. |
| Suggested FAQ | What should buyers know about Wide fit? Runner X has a Wide option in EU 42 in Indonesia at IDR 799,000. |
| Review criteria | Verify the market and current product facts. Match the brand voice. Do not promise stock, medical benefits, AI placement or sales. Add the published URL and review date. |

### Where does the proposed copy come from?

Allow a validated summary and selection among fixed templates using the exact approved statement. Offer the verbatim statement as fallback. Keep facts, source version, placement, counts and review criteria server-generated. Any edit invalidates confirmation. Editors adapt copy through the publication process.

Show every field that will be copied. Editing must not change the source or counts. Keep creation disabled until the user confirms **I reviewed the claim and project audience**. Do not move internal pages, customer ticket content, or complete AI answers into the project.

> The handoff produces an issue link the team can open. The copywriter decides on the final language. The team publishes the change through its usual website process.

## 10 After the page is updated

**Keep two questions separate.** Is the needed information now on the page? Does the model appear more often in a new AI sample? The answers can differ.

### Recheck workflow

1. Open History and select **Review update** on a check that created a task. Reread the source and permissions. Show the previous version, change goal, latest timestamp, and Jira link if it is still accessible.
2. Ask the user to enter the latest text from the same URL, its capture time, and the review result. Show before-and-after excerpts. Confirm **Present** to mark **Page updated**, with the reviewer’s name and app timestamp.
3. Keep **Run again** as a separate action. Use new answers, create a new check ID, and link it to the original check. Preserve the original result. Jira status does not need to change automatically.
4. After an update, if the product is still rarely mentioned but the fact is present, show **COVERED**. Do not create the same editorial task again.

### What can be compared?

| Condition | How to display it |
| --- | --- |
| Same question, market, language, channel, model version, search tool, and alias list | Show both fractions, sample sizes, and dates. Indicate whether the page changed. |
| Unknown model, different context, or import from another channel | Show results side by side with the **Different conditions** label. Hide up-or-down indicators. |
| Simulated sample and live data | Keep fully separate. Do not use a simulation as a benchmark for real testing. |
| Old data has been deleted | Keep only information that is still permitted. Request a new check. |

### Examples of useful outcomes

**Page information** · The Wide option was not explained before. The editor verifies the new explanation afterward.

**AI answers** · 1/5 before and 1/5 after. No visible change. There is no evidence that the page update affected the model’s decision.

## 11 Screens, navigation, and failure states

**Three views on one Jira project page.** Use Atlassian component patterns, English for judges, and one primary action per step. Show the data source in every view.

### A · Check

| Screen area | Content and actions |
| --- | --- |
| Header | Viscover · New check · History · Products |
| Two inputs | Product [Runner X] · Buyer question [Which running shoes for wide feet ...?] |
| Source | Sample / Import · Market ID · English · Check now |
| Waiting | Import progress, valid and failed counts, and recovery action |

### B · Evidence

| Section | Information to inspect |
| --- | --- |
| Results | Runner X 1/5 · Brand R 2/5 · 4 answers mention alternatives without Runner X. |
| Evidence | Compare answers → Check fit → Review page. Keep the question, mode, product and market visible. Reopen original sources on demand. Show a compact read-only approved fact in step 3. |
| Decision | Checklists for fit, relevant answers, and public information. **Why this result?** explains the failed condition and next step. |

### C · Brief and History

Show an editable validated summary and wording selector, project audience preview, **Create Jira issue**, then **Open issue**. In History, show the product, question, mode, time, result, and recheck or delete actions. Older versions are read-only.

### Failure behavior

- **Site not connected** · Allow counting and show connection instructions. **403** · Hide old evidence and request access. **429** · Show when to retry.
- **Not enough data** · Show partial results and the number of failures. **Task creation uncertain** · Direct the user to check Jira before trying again.
- At 360 px wide, stack evidence vertically. The full workflow must work with a keyboard, clear focus, text status, at least 4.5:1 contrast, and progress updates announced by screen readers.

## 12 App architecture

**Use TypeScript on Forge, React Custom UI, and one Jira project page.** Separate counting logic from the UI, AI provider, and Jira writes so sample data, imports, and live results use the same rules.

### Responsibility split

| Component | Purpose and boundary |
| --- | --- |
| Custom UI · jira:projectPage | Forms, evidence views, preview, and history. Use @forge/bridge to invoke resolvers and open permitted links. |
| Resolver · @forge/resolver | Validate inputs and trusted context, check permissions, read Confluence, evaluate decisions, and create issues as the user. |
| Domain · plain TypeScript | Normalization, counts, decision rules, brief templates, and comparisons. No network access. |
| Forge storage | Private records in KVS. Prove conditional entity transactions for shared reservations before enabling handoff. |

### Project setup order

1. Install a Node version supported by Forge CLI. Run `npm install -g @forge/cli`, `forge login`, then `forge site provision` if a development site is needed. Protect the token. [S3]
2. Use `forge create` and select the Jira project page Custom UI template. Set runtime to `nodejs24.x`. In `app.compatibility`, set Jira required true and Confluence required false from the start. [S8-S9]
3. Build the frontend resource at the manifest path. Run `forge lint`, `forge deploy`, and `forge install --demo-site` for a demo site or `forge install` for another site. Install Jira first. Connect Confluence on the same site.
4. Confirm that ordinary users can open the project page before building charts or external integrations. Test each permission change with the appropriate install or upgrade. Confirm separate site and admin/member accounts early. Measure permission checks, source reads and write latency. Run the two-worker experiment in §14.

## 13 Data and operations contract

**The server creates all internal IDs.** Get user, installation, and project identity from trusted resolver context. Validate ownership of every object. The browser may only propose IDs for objects owned by the user. [S10]

| Object | Minimum fields and rules |
| --- | --- |
| Product | id, revision, productKey, brand, model, aliases, rivals, market, locale, pageId, topic, publicUrl. Profile is scoped to the user and project. |
| Run | id, parentId?, productRevision, question, source, channel, modelVersion, country, locale, configHash, createdAt, expectedCount, state. Save the comparator configuration as it was at the time. | Store an immutable product snapshot. Page history by installation, project and user.
| Attempt | runId, attemptId, status, capturedAt, text, citations, providerId?, errorCode?. One key per attempt. |
| Review | Schema version, run ID, source and fact versions, relevance status and selected IDs, stable requirement IDs with fit and reason, optional excerpt, capture time, coverage and reason, reviewer and time. Exclude private page contents. |
| Handoff | scopeHash, runId, reviewHash, state, issueId?, issueKey?, createdAt. Distinguish PENDING, CREATED, UNKNOWN, and CLOSED. |

### Operations called by the UI

- **saveProduct / getEvidence** · Return the profile revision or currently viewable facts with version. Reject stale revisions after the profile changes.
- **startRun / getRun / listRuns** · Accept profile ID, question, source, and mode-specific data. Return runId and status. Show progress from attempt keys; do not increment a shared counter concurrently.
- **reviewRun / previewBrief / createIssue** · Send human choices and evidence versions. Recompute the result on the server. Do not trust READY status or counts from the browser.
- **reviewUpdate / deleteRun** · Record a new verification without changing the original data, or delete check data. A page, profile, or observation change invalidates dependent reviews.

> Use stable error codes, short messages, and recovery guidance. Process states QUEUED, RUNNING, COMPLETE, PARTIAL, and FAILED are separate from the editorial decisions in section 08.

## 14 Atlassian integration

**Planned minimum permissions** · `read:jira-work`, `write:jira-work`, `read:page:confluence`, and `storage:app`. Test scopes against the operations actually used. Use `api.asUser()` and `route` for product calls from the resolver. [S11-S15]

### Read and verify

| When | Call and follow-up |
| --- | --- |
| Every project operation | GET /rest/api/3/mypermissions with trusted projectId and explicit permissions. Require BROWSE_PROJECTS and recheck CREATE_ISSUES before handoff. Check project administration and issue access for reconciliation. |
| During review and before creating a task | GET /wiki/api/v2/pages/{id}?body-format=storage. Check that the page is active and read its version. Parse permitted table text without executing HTML or macros. |

Use a non-executing parser with external entities disabled. Locate the unique Product facts table using §05 headers. Decode entities, nested text, date attributes and supported status labels. Reject ambiguous tables, unsupported macros and noncurrent pages with precise row or column guidance.

| Jira metadata | Required behavior |
| --- | --- |
| When selecting an issue type | GET /rest/api/3/issue/createmeta/{projectIdOrKey}/issuetypes, then subpath /{issueTypeId}. Read pagination, select a creatable non-subtask type, and check required fields. |
| Optional, need-related issues | POST /rest/api/3/search/jql. Use validated project and keys. Fetch minimal fields. Count unique issues selected by a human without copying issue contents. |

### Safely create one task

1. Derive the shared key from installation, project, shared product key, market, canonical page, topic and demo boundary. Real imports and future Live share production scope. Exclude user and run.
2. Recheck permissions, source version, facts, exact payload and reservation generation. Require exclusive creation without active TTL. In GD-02 prove conditional transitions and deletion protection with competing workers. First-writer protection alone is insufficient. Block affected writes if the proof fails.
3. Send one POST /rest/api/3/issue. Use project.id, issuetype.id, summary, and a description in Atlassian Document Format. Save the id and key from a successful response.
4. Unsupported required fields allow explicit manual export after acquiring the same reservation. Preview takes no lock. Explain the hold before export. Keep the hold until reconciliation. Embed an opaque reference in both paths. Never send an automatic POST for a manual export.
5. On timeout, crash or uncertain acceptance, keep UNKNOWN or stranded PENDING locked. No blind retries or manual fallback. A project administrator with current access verifies project, scope, issue and reference. Link confirmed success. Require proven noncreation and a terminated worker before retry. Neither elapsed time nor empty search suffices. Protect every transition against stale workers and concurrent reconcilers.
6. Page verification is separate from closure. An authorized administrator confirms Jira completion before CLOSED. Require new evidence and review to reopen. Invalidate stale previews across deletion, closure, expiry and recreation.

> **Amendment `D-Alt` (approved 21 December 2026):** Where in-flight KVS completion after invocation timeout cannot be directly observed, use the approved fail-closed two-phase custom-entity reservation (`src/backend/gd10/forge-reservation.ts`, verified locally via `tests/gd10-forge-adapter.ts`): strict conditional transactions (`createExclusive`, `conditionalSet`, `conditionalDelete`; no unconditional overwrite), no active TTL, and a 30 s hard invocation ceiling (`FORGE_HARD_INVOCATION_CEILING_MS = 30_000`: 25 s Forge timeout + 5 s clock-skew margin). `ADMIN_VERIFIED_NONCREATION` release requires an authorized project admin with current `browse` + `sourceAccess`, `now() >= invocationDeadlineAt`, `adminConfirmedNoIssueInJira === true`, a trimmed audit note `>= 10` characters, and a conditional delete matching `expectedRevision` and `expectedGeneration`; `EMPTY_SEARCH` remains strictly rejected. Post-dispatch failure in `recordDispatchResult` leaves `PENDING` held (zero retries). Closed records retain for 30 days and require fresh `evidenceHash` and `reviewHash` to reopen. Live Forge custom-entity wiring and Jira writes remain disabled pending separate authorization.

## 15 Live API testing

**Deferred roadmap only.** GD-12 is outside the competition release. Revalidate all model, cost, privacy, quota and runtime assumptions below before future use.

### Server request

| Parameter | Planned value |
| --- | --- |
| Destination | POST https://api.openai.com/v1/responses. In manifest permissions.external.fetch.backend, allow only https://api.openai.com. |
| Model | GEO_MODEL variable. Initial candidate: gpt-5.4-mini-2026-03-17. Record the actual model from the response. Do not switch models silently. |
| Input | Fixed instructions to answer in the selected language using public sources. Send a neutral question and country. Do not include the target, competitors, or internal data. |
| Tool | tools contains web_search with approximate user_location and country. Set tool_choice to required, max_tool_calls to 2, max_output_tokens to 1500, and store to false. |
| Valid answer | Status is completed, a web_search_call has completed, and text is non-empty. Show available url_citation links clearly beside their sentences. |

### Execution and cost

- Separate search from the UI. Use `queue.push({ body: { runId, attemptId } })` from @forge/events v2 or later. Add signed storage context or a random ID to locate the record. The consumer reads event.body. [S16]
- Set the consumer limit to 90 seconds and network timeout to 60 seconds. The UI polls every 3 seconds, then slows after 30 seconds. After 120 seconds, offer a return to History.
- One run contains 3 attempts. For the pilot, allow at most 1 active run and 3 live runs per installation per UTC day. Reserve a slot and attempt key before the call. Disable SDK automatic retries. After failure, explain the cost and request consent for another check.
- Record actual usage. Cost depends on tokens, searches, and current rates. Disable Live if the key, consent, quota, or team budget is unavailable.

## 16 Security and privacy

**Competition boundary** · Process samples and imports in Forge. Send no content to an AI provider.

### Pilot data policy

| Data group | Storage | Controls |
| --- | --- | --- |
| Private pages and Jira issues | Fetch when needed. Store IDs, version, and fact hash, not document bodies. | Read again as the user. If access is revoked, hide facts and block handoff. |
| Questions, answers, and public text | KVS per user and project, with a 7-day access limit. Maximum 12,000 characters per answer and 20,000 per page text. | Delete button. Reject expired data when reading. TTL and scheduled cleanup for residual records. |
| Profiles and work links | Keep profiles until deleted. Keep the task index while active, then up to 30 days after closure. | Show issues only to users with permission. Deleting a run does not delete a Jira issue already created. |
| Logs | Technical state and trace IDs only. | Exclude credentials, hidden issue keys and user content. |

### Required input and deletion safeguards

- Reject sensitive inputs and ask users to redact private information. Future GD-12 requires explicit consent, provider retention disclosure, cost limits and verified attempt admission.
- Treat AI responses, imported files, and page text as untrusted data. Render plain text. Validate schema and file size (512 KB maximum), require HTTPS links, and escape output. Do not fetch user URLs from the server or run commands found in sources.
- Before deleting active data, show what will be lost, cancel pending work, and prevent late events from recreating deleted records.

## 17 Validation without enterprise access

**Main hypothesis** · Given the same answers, a person can find a worthwhile change faster and hand off fewer incorrect suggestions because the evidence is presented together.

### A test two team members can run

1. Create two comparable cases: one shoe and one desk lamp. Swap cases between builders. Prepare expected answers before opening the app. Use the same product documents and simulated website copies in each comparison.
2. Complete one case manually using separate files. Complete the other in the app. The second member reverses the order. Record the time from opening the question to a correct decision with a reason and, if relevant, a brief.
3. Compare results with the rules. Record requested help, confusing clicks, suggestions that should not have passed, and provider wait time. Retest after fixes. Do not describe the two builders as customer respondents.

### Internal acceptance targets

| Measure | How to measure | Pre-release target |
| --- | --- | --- |
| Accuracy | Expected result matches the reference case decision. | All required scenarios pass, with zero incorrect READY results in guard cases. |
| Ease of use | Time from opening the page to the first preview in sample mode. | Both builders finish within 3 minutes without verbal instructions. |
| Reliability | Install from the link, change data, and create a task from two clicks. | Works on a clean site, creates exactly one issue, and needs no private judge key. |
| Evidence | Inspect every factual sentence in the brief. | Every product claim traces to an active approved row. |

### After the hackathon

Recruit 3–5 marketers, including users of GEO tools. Ask them to show a recent task and try a case themselves. Measure how many findings editors accept, time to decision, and reasons for rejection. If the main obstacle differs, retest the product target before expanding channels.

> The targets above are internal criteria. We do not yet have customer data, evidence of time saved, revenue impact, or measured visibility gains.

## 18 Acceptance matrix

**Two testing layers.** Local logic scenarios are listed in section 26. Rows marked Forge or UI must be tested after implementation using a real installation. Save pass or fail evidence by ID.

| ID | Deliberately created condition | Expected result |
| --- | --- | --- |
| A01 | Runner X with five reference answers | Model 1/5, brand 2/5, A 4/5, B 3/5, 4 misses, READY after review. |
| A02 | Alias, capitalization, URL, model X2, and repetition | No false or duplicate counts within one answer. |
| A03 | Branded prompt, malformed data, or fewer than 3 valid results | INVALID_INPUT or NEED_MORE. Do not create a task. |
| A04 | Model appears often, or a competitor appears just once without the model | NO_SIGNAL, even when facts are good. |
| A05 | Version changed, DRAFT, expired, wrong market, or missing fact | VERIFY_FACT and no public claim. |
| A06 | Price is too high, answer is negative, or evidence is unreviewed | NOT_FIT or REVIEW, depending on human review. |
| A07 | Already explained with a synonym or information conflicts | COVERED or CONFLICT. Handoff is disabled. |
| A08 | Lamp product, new question, different answers | Count the new data. Changing evidence changes the decision. |
| A09 · Forge | Page access revoked, another user’s run, or forged project | Reject reads and writes. No history leak. |
| A10 · Forge | Double-click, Jira timeout, or unsupported required field | At most one task, reconcile uncertainty, provide a safe manual alternative. |
| A11 · Deferred with GD-12 | Provider quota, failure and redelivery | Record as deferred. Require no duplicate billing before future activation. |
| A12 · UI | Question changed, narrow screen, keyboard navigation, rerun | Do not reuse old results. Evidence opens and comparisons remain honest. |
| A13 · Forge | Delete run, wait for a late event, try install link from outside the team | Run does not return. A new user can test sample and new input. |

## 19 Two-builder work plan

**Planning assumption** · Two people can work about 5–7 focused hours per full day. A handles user experience and product logic. B handles Forge, integrations, and security. Each reviews the other’s work.

| WIB date | Builder A | Builder B | Required end-of-day result |
| --- | --- | --- | --- |
| Kickoff | Agree contracts and domain fixtures. | Verify site access and storage transitions. | Record remaining work and hours by owner. |
| Sun 20 Dec | Import, evidence, review, preview and pure parsing fixtures. | Confluence, storage, permissions and safe Jira creation. | Risk review at 16:00. Target internal demo at 18:00. |
| Mon 21 Dec | Recheck, history, accessibility, paired comparison and English demo. | Harden writes, verify permissions and rehearse authorized clean installation. | Freeze features by 12:30. Reserve time for tests and submission. |
| Tue 22 Dec | Review video, guide, and entry fields. GD-19. | Recheck link and permissions. GD-20. | Submit before 18:00 WIB and save confirmation. |

### If running late

If blocked on 20 December, demonstrate available sample and import paths internally. Keep P1 deferred. Withhold release if mandatory evidence, access controls, duplicate prevention or clean installation are incomplete.

> Start GD-01 and GD-02 in parallel. Use the task list in section 23 for order, dependencies, estimated hours, and completion criteria. These estimates are working assumptions to adjust after the first Forge test.

## 20 Judging and video strategy

**Main track** · Apps for Business Teams. Initial judging checks eligibility and fit. The five later criteria have equal weight. For a tie, the rules determine the tie-break order. [S1-S2]

| Criterion | Evidence judges should be able to see |
| --- | --- |
| Technological Implementation · 20% | Change the input, read a real page, and create an issue. Test a permission or version change. No result path is hard-coded to Runner X. |
| Design · 20% | Two initial inputs, visible source, clear reason, and clear next step throughout. |
| Potential Impact · 20% | Show editor work avoided when a claim is already present. Use measured test results if available. |
| Innovation/Idea · 20% | Connect external answers, approved internal facts, public text, and editorial decisions in one workflow that blocks weak claims. |
| Presentation · 20% | One English-language story, functioning app recording, and a decision that changes when the evidence changes. |

### Target video flow, 4 minutes 15 seconds

- **00.00–00.30** · A buyer searches for Wide shoes. Show the question and labeled simulated data.
- **00.30–01.20** · Open the counts. Explain the distinction between brand and model names. Select an answer that mentions only a competitor.
- **01.20–02.25** · Show the team’s sample Confluence fact page and product text that does not explain width. Review it as a marketer.
- **02.25–03.20** · Choose a template, validate the summary and audience, create one issue and open it.
- **03.20–04.15** · Show corrected text and COVERED status. Show a second, different input. End with the decision, without promising a sales increase.

**Bonus** · Consider Best Agents only if the rovo:agent module truly works and can explain permitted evidence. Without that proof, submit to the main track only. [S2, S22]

## 21 Submission checklist

**Official deadline** · Tuesday, 22 December 2026 at 12:00 PST, equivalent to Wednesday, 23 December at 03:00 WIB. The internal target of Tuesday at 18:00 WIB leaves 9 hours. Recheck the organizers’ announcement before submitting. [S1-S2]

### Judge installation

1. Rebuild the frontend and run tests. Confirm production configuration and secrets. Run `forge lint` and `forge deploy -e production`. Record the deployed version.
2. In Developer Console, open the app, select **Distribution**, **Edit**, then **Sharing** for access outside the organization. Complete the details, save, and copy the installation link. Use an app without a Marketplace license request so the installation link can be shared. [S21]
3. Use a second admin account on a separate site. Test Jira installation, Confluence connection, and ordinary-member access. Confirm **Try sample** and **Import answers** work outside the team environment.
4. Follow the English guide from the beginning. Test changed inputs, document reads, creation of one issue, and a negative case. Do not show personal data, keys, or sources you are not authorized to use.

> **Scope Exception `S-01` (approved 21 December 2026):** Only `viscover.atlassian.net` is currently available (no separate clean second site exists). For GD-18, the approved substitute rehearses cold/fresh-project installation in a disposable Jira project on `viscover.atlassian.net` using authorized admin and ordinary-member accounts. **Residual risk:** an external second-tenant cold install from the outside-team distribution link has not been tested by the team and remains a documented limitation.

### Devpost and maintenance

- Confirm that the team meets requirements, all members are registered, and one representative owns the submission. Verify original work and permission to use materials, APIs, and data.
- Fill in the feature description, problem, users, use of Forge and Atlassian products, track, installation link, and complete setup instructions. Include bonus evidence only if selected.
- Publish a public YouTube demo, preferably under 5 minutes. Use English or provide English translations for all materials. Avoid third-party brands and copyrighted material without permission.
- Open every link from another account. Submit and save proof. Do not change the submission after the deadline. Keep links and test access available throughout judging, 5 January to 3 February 2027. Keep the submitted build stable through 4 February 2027 at 08:00 WIB. Use staging for further changes and verify media rights before recording.

> Pause submission if judges cannot use the link, the video shows unavailable capabilities, or data access is unsafe. Fix these before the internal deadline.

## 22 References and evidence trail

Reviewed on 17 December 2026. Select a reference name to open its source. Official rules and product documentation take precedence over the implementation plan if they change.

### Competition, user needs, and comparisons

| ID | Reference | Use |
| --- | --- | --- |
| S1 | [Codegeist 2026](https://codegeist2026.devpost.com/) | Track and deadline. |
| S2 | [Official Rules](https://codegeist2026.devpost.com/rules) | Eligibility, bonus, judging, and access period. |
| S3 | [Resources](https://codegeist2026.devpost.com/resources) · [Forge setup](https://developer.atlassian.com/platform/forge/getting-started/) | Developer and site setup. |
| S4 | [SkuWatch FAQ](https://visibility.skuwatch.app/faq/) | Vendor’s claimed functionality. |
| S5 | [Peec Agent and Actions](https://peec.ai/blog/turn-opportunities-into-impact-with-peec-agent-and-actions) | Commercial comparison. |
| S6 | [Casey Burridge, GravityKit](https://caseyrb.com/blog/mentions-arent-enough-for-geo/) | Experience of one practitioner. |
| S7 | [WebGlazer](https://github.com/webglazer/ai-visibility-api-vs-ui-study) · [DOI dataset](https://doi.org/10.17632/6w5rbcxsdk.1) | Archive prompt g-reco-0122, 3 web channels, 5 answers per channel. Internally recounted. |

### Development contract

| ID | Documentation | Referenced decision |
| --- | --- | --- |
| S8 | [App compatibility](https://developer.atlassian.com/platform/forge/app-compatibility/) | Jira is primary; Confluence is connected. |
| S9 | [Project page](https://developer.atlassian.com/platform/forge/manifest-reference/modules/jira-project-page/) · [Manifest](https://developer.atlassian.com/platform/forge/manifest-reference/) | Module and runtime. |
| S10 | [App context security](https://developer.atlassian.com/platform/forge/app-context-security/) | Resolver authorization. |
| S11 | [Jira permissions](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-permissions/) | User access. |
| S12 | [Confluence pages](https://developer.atlassian.com/cloud/confluence/rest/v2/api-group-page/) | Read one page. |
| S13 | [Jira issues](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issues/) | Metadata and task creation. |
| S14 | [Issue search](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issue-search/) | Optional limited search. |
| S15 | [Forge KVS](https://developer.atlassian.com/platform/forge/storage-reference/kvs-api/) | Storage and reservation. |
| S16 | [Async events](https://developer.atlassian.com/platform/forge/runtime-reference/async-events-api/) · [Limits](https://developer.atlassian.com/platform/forge/limits-invocation/) | Queue and execution time. |
| S17 | [Permissions](https://developer.atlassian.com/platform/forge/manifest-reference/permissions/) · [Web search](https://developers.openai.com/api/docs/guides/tools-web-search/) | Outbound access, search, and citations. |
| S18 | [Model](https://developers.openai.com/api/docs/models/gpt-5.4-mini) · [Responses](https://developers.openai.com/api/reference/resources/responses/methods/create) | Candidate model and parameters. |
| S19 | [OpenAI data controls](https://developers.openai.com/api/docs/guides/your-data/) | Provider retention. |
| S20 | [Forge variables](https://developer.atlassian.com/platform/forge/cli-reference/variables-set/) | Secret configuration. |
| S21 | [Distribution](https://developer.atlassian.com/platform/forge/distribute-your-apps/) | Installation link. |
| S22 | [Rovo agent](https://developer.atlassian.com/platform/forge/manifest-reference/modules/rovo-agent/) | Optional bonus. |

## 23 Implementation backlog

GD dates and hours below are original estimates. Use §19 for current checkpoints. Removing GD-12 leaves 53.5 of 57.5 original hours. The alternative 39-hour schedule excludes retained safeguards. Re-estimate by owner after GD-02.

### GD-01 Define the product decision contract

**P0** · Builder A · 2026-12-17 WIB · 3 hours

- **Prerequisite** · None
- **Reference** · PRD 01–08 · Tests A01–A08
- **Work** · Review the fixtures, run the offline oracle, and agree on the English UI states.
- **Done when** · Document the field mapping, counts, and all nine outcomes. Share it with B.

### GD-02 Bootstrap the Forge project and test site

**P0** · Builder B · 2026-12-17 WIB · 3 hours

- **Prerequisite** · None
- **Reference** · PRD 12–14 · Test A09
- **Work** · Provision the test site and contributor access. Define Jira as required and Confluence as optional. Prove the conditional storage design, same-site read and second-site access plan before committing to write support.
- **Done when** · Both builders can open a project page. Test an authenticated resolver and confirm project context.

### GD-03 Build product setup and answer import

**P0** · Builder A · 2026-12-18 WIB · 3 hours

- **Prerequisite** · GD-01
- **Reference** · PRD 05–06 · Tests A03, A08, A12
- **Work** · Create profile inputs and sample/import screens. Accept a new question with a new batch.
- **Done when** · Changing a question clears old data. Malformed or mixed batches show a corrective message.

### GD-04 Protect project data and persist runs

**P0** · Builder B · 2026-12-18 WIB · 3 hours

- **Prerequisite** · GD-02
- **Reference** · PRD 12–13, 16 · Tests A09, A13
- **Work** · Implement scoped records, authorization, revisions, and attempt status.
- **Done when** · Cross-account and cross-project access fail. Run history returns only fresh owned records.

### GD-05 Show evidence and reproducible counts

**P0** · Builder A · 2026-12-18 WIB · 3 hours

- **Prerequisite** · GD-01, GD-03
- **Reference** · PRD 06–07, 11 · Tests A01–A04
- **Work** · Port the counting logic and make every count reveal its contributing answers.
- **Done when** · Pass all count checks. Show source, exclusions, citations, and separate brand from model.

### GD-06 Read the selected Confluence fact table

**P0** · Builder B · 2026-12-18 WIB · 3 hours

- **Prerequisite** · GD-04
- **Reference** · PRD 05, 14, 16 · Tests A05, A07, A09
- **Work** · Read one page as the viewer and validate schema, approval, product, market, and date.
- **Done when** · A fresh page version is shown. Revoked access hides old evidence. A malformed table is actionable.

### GD-07 Implement review and editorial decisions

**P0** · Builder A · 2026-12-19 WIB · 4 hours

- **Prerequisite** · GD-05, GD-06
- **Reference** · PRD 07–08, 11 · Tests A01–A08
- **Work** · Build evidence review and send explicit human choices to the server. Recalculate server-side.
- **Done when** · No write from non-READY cases. Port fixture checks and test updated evidence.

### GD-08 Resolve Jira capabilities and preview supported fields

**P0** · Builder B · 2026-12-19 WIB · 3 hours

- **Prerequisite** · GD-04, GD-06
- **Reference** · PRD 09, 14 · Tests A09–A10
- **Work** · Check permissions and metadata. Build server-side ADF with allowed fields only.
- **Done when** · A custom issue type works. Insufficient permissions do not expose restricted facts.

### GD-09 Review the copy brief before handoff

**P0** · Builder A · 2026-12-19 WIB · 2 hours

- **Prerequisite** · GD-07, GD-08
- **Reference** · PRD 09, 11 · Tests A01, A10
- **Work** · Allow summary validation and template selection. Protect approved content and require audience consent.
- **Done when** · A reviewer can preview without writing and can open a successfully created issue.

### GD-10 Create a single Jira issue safely

**P0** · Builder B · 2026-12-19 WIB · 3 hours

- **Prerequisite** · GD-07, GD-08
- **Reference** · PRD 09, 14, 16 · Tests A05, A09–A10
- **Work** · Implement §14 shared reservations, conditional transitions, explicit manual export and administrator reconciliation.
- **Done when** · Double clicks in two sessions create one issue. A timeout enters reconciliation.

### GD-11 Add page verification and comparable reruns

**P0** · Builder A · 2026-12-20 WIB · 3 hours

- **Prerequisite** · GD-09, GD-10
- **Reference** · PRD 10, 13, 16 · Tests A07, A12–A13
- **Work** · Show previous and new public text, separate page review from visibility, and add deletion.
- **Done when** · Updated text yields COVERED. Incompatible sources are flagged. Original runs remain unchanged.

### GD-12 Deferred · opt-in web search provider

**Post-competition** · Builder B · Original estimate 4 hours

- **Prerequisite** · GD-04, GD-05
- **Reference** · PRD 06, 15–16 · Tests A03, A11
- **Work** · Build async attempts, outbound filtering, consent, quotas, and a feature flag. Confirm model access before recording.
- **Done when** · A valid run has fresh evidence with links. No raw internal text leaves Forge. Missing keys keep imports available.

### GD-13 Finish accessible error and progress states

**P0** · Builder A · 2026-12-20 WIB · 3 hours

- **Prerequisite** · GD-11
- **Reference** · PRD 06, 11, 16 · Test A12
- **Work** · Exercise keyboard navigation, narrow screens, partial imports, access changes and recovery.
- **Done when** · Every state explains the next step. Verify the 360 px layout and a complete keyboard run.

### GD-14 Exercise failure modes and freeze scope

**P0** · Builder B · 2026-12-20 WIB · 2 hours

- **Prerequisite** · GD-10
- **Reference** · PRD 14, 16, 18 · Tests A09, A10, A12, A13
- **Work** · Test ten sessions in two projects, access loss, throttling, manual and automatic races, stale workers, uncertain writes and deletion.
- **Done when** · Required checks have evidence. Keep provider-only A11 deferred and label failures honestly.

### GD-15 Run the two-person task comparison

**P0** · Builder A · 2026-12-21 WIB · 2 hours

- **Prerequisite** · GD-13, GD-14
- **Reference** · PRD 17–18 · Tests A01–A08, A12
- **Work** · Time both test cases, reverse task order, and record manual help and incorrect outcomes.
- **Done when** · Log actual measurements with the sample size. Capture blockers for B.

### GD-16 Deploy the production build and enable sharing

**P0** · Builder B · 2026-12-21 WIB · 3 hours

- **Prerequisite** · GD-13, GD-14
- **Reference** · PRD 12, 21 · Tests A09, A13
- **Work** · Deploy the reviewed build. Generate the external install link and configure production separately.
- **Done when** · A clean-site admin can install Jira and connect Confluence. Verify sample and import.

### GD-17 Record the English demonstration and prepare the entry

**P0** · Builder A · 2026-12-21 WIB · 4 hours

- **Prerequisite** · GD-15, GD-16
- **Reference** · PRD 20–21 · Tests A01, A07, A10
- **Work** · Record the release candidate with permitted fictional data. Prepare the public video and Devpost copy.
- **Done when** · Recording stays under five minutes, labels all simulations, and shows a real Jira handoff.

### GD-18 Rehearse the judge guide on a clean site

**P0** · Builder B · 2026-12-21 WIB · 3 hours

- **Prerequisite** · GD-16
- **Reference** · PRD 18, 21 · Tests A08–A13
- **Work** · Use a second account, create a test issue, and verify one negative case and a different product.
- **Done when** · Guide and install link work without team credentials. Document any configuration.

### GD-19 Check the submission and submit as representative

**P0** · Builder A · 2026-12-22 WIB · 2 hours

- **Prerequisite** · GD-17, GD-18, GD-20
- **Reference** · PRD 20–21 · Tests A01–A13
- **Work** · Verify English fields, video visibility, and consent. Submit after GD-20 clears.
- **Done when** · Save submission confirmation before 18:00 WIB. Keep access through judging.

### GD-20 Confirm public access and issue the go decision

**P0** · Builder B · 2026-12-22 WIB · 1.5 hours

- **Prerequisite** · GD-17, GD-18
- **Reference** · PRD 21 · Tests A09–A13
- **Work** · Independently check the install link, video, and access from outside the team. Share results with A.
- **Done when** · Document a go decision or identify a blocking item with an owner.

## 24 Implementation notes

Use PRD sections 05–16 as the product reference. This page describes implementation decisions shared by A and B. The function names below are proposed internal contracts. Reference files do not need to be imported into the frontend.

### First workflow to make work

1. A writes the first test for A01 using data from section 25 and reference results from section 26. B creates the Forge page and one resolver that returns only the current user’s capabilities.
2. Agree on the response for one result card. A builds the two-input form and evidence list from JSON. B builds a server validator to reload the profile and create a run in the active project.
3. Connect **Try sample** to the same counting path as **Import answers**. Counts must change when answers are edited. Keep fixtures with human reference answers separate from data loaded by the UI.
4. Connect Confluence, review, preview and Jira. Exercise stale versions, failure states and access changes.

### Suggested structure

```text
manifest.yml
src/
  index.ts                  resolver with context and permission checks
  domain/
    schema.ts               input shape and size limits
    mentions.ts             tokens, aliases, evidence, and counts
    decision.ts             section 08 decision order
    brief.ts                preview and allowed fields
  infra/
    store.ts                keys, TTL, index, and reservation
    confluence.ts           fact table and version hash
    jira.ts                 permissions, metadata, ADF, and reconciliation
static/app/src/
  Check.tsx   Evidence.tsx   Brief.tsx   History.tsx   Product.tsx
tests/
  domain/   resolvers/   fixtures/
```

### Minimum payload shape

| invoke | Browser input allowed | UI response required |
| --- | --- | --- |
| getCapabilities | no client authority | allowed actions and setup guidance |
| saveProduct | optional id, revision, validated profile | productId, revision, warnings |
| startRun | productId, revision, question, source, batch or consent, clientRequestId | runId, state, expectedCount, sourceLabel |
| getRun | runId | state, counts, attempts, missIds, skipped, decision, reason, availableActions |
| getEvidence | runId | approvedRow if permitted, sourceVersion, factHash, page URL, access status |
| reviewRun | runId, schemaVersion, sourceVersion, factHash, relevance status and IDs, requirements with fit and reasons, optional page evidence per §08 | decision, reason, reviewHash |
| previewBrief | runId, reviewHash, typeId, summary, templateId | validated preview, available types, audience, previewHash |
| createIssue / reserveManualHandoff | runId, reviewHash, typeId, validated summary, templateId, consent, previewHash | authorized issue link or held state and allowed action |
| reconcileHandoff | reference, expected generation, candidate key or verified outcome | authorized result or generic hold |
| reviewUpdate | runId, publicText, capturedAt, coverage, coverageReason | pageStatus, reviewedAt, nextAction |
| listRuns / deleteRun | cursor or runId | permitted list or deletion result |

Return ok and data or a stable code, field, safe message, recovery action, possible effects, retry bound, earliest retry and trace ID. WRITE_UNKNOWN allows zero retries until reconciliation. Never disclose private content or credentials.

#### Import shape

- Accept only the `batch` object from section 25 as import input. The complete JSON for local tools contains `source` and `review`, which the import endpoint must reject. Enforce a strict schema. Product, authorization, decisions, and approval cannot be imported with answers.
- Preserve `kind=SIMULATED` for demos. For other uploads the user identifies as real, use `USER_SUPPLIED` and label them accordingly. Reject imported LIVE provenance. For imports, channel identity is the user’s description. Show the origin for every result.
- For manual cards, use a random observation ID and UTC timestamp per answer. Ask the user to enter the source, confirm the question is the same, confirm each identical repeat, and state that they have the right to use the data. Do not accept raw customer ticket contents.
- User-pasted text represents an excerpt. Use the phrase **Missing from reviewed text**. Never conclude that a fact is missing from the whole site. If the page is incomplete, the user selects **Unsure**.
- The app must not trust READY status, age, approval, or counts from a file. Start new data with an empty review. Offline snapshots are test inputs only. For connected data, use server time and the current source version.

#### Evidence and comparison

For each answer, store the original text span that triggered a match. Exclude URLs from counting but retain valid source links in the view. If a competitor phrase and product term appear in the same sentence, show this as a hypothesis and link to that sentence. Without a relevant quote, state that the cause is unknown. Count negative mentions of the product and allow users to flag them.

Build `configHash` from canonical JSON containing the question, market, language, source, channel, model version, instruction version and search parameters, product, and sorted alias set. Do not include date or page text in this hash. Build a separate `reviewHash` containing page version, fact hash, public text hash, reviewer choices, and answer hash. Build `previewHash` from reviewHash, reservation generation, issue type, and the exact content to be sent. Verify again on final click.

#### Write integrity

- Browser context does not determine ownership or project. Get resolver context, check Jira access, and reread the source just before writing. If the version changed, invalidate old consent. Prevent reuse of an old preview.
- Apply the cross-user key and closure rules in §14. Keep real imports separate from demos. Reserve the same production scope for any future provider.
- Apply §14 on uncertain writes. Allow only administrator reconciliation. Never expose inaccessible issue metadata.
- Check the version again when opening the brief. A PUBLIC_OK statement already shared does not disappear from Jira automatically when Confluence access changes. Explain this before confirmation and limit task content.

### Release decisions

- Record GD-12 and the provider-only A11 checks as deferred. Publish only verified capabilities.
- In distribution settings, choose Jira as the primary app. If both apps are selected in the installation link, use a site with both and test installation and connection. State the configuration actually tested in the judge guide. Sample mode without a Confluence connection is different from installing on a Jira-only site.
- Test deletion, user permission changes, and reconciliation as both an admin and an ordinary member. Record results using section 26’s format. Check every video claim against the installable version.

## 25 Simulated data and Confluence table

The two JSON examples below include profiles, answers, facts, public excerpts, and **human review results**. For an app simulation, load answers from `batch` and start with an empty review. The `review` values are for test comparison only. Use the fixed `asOf` date in local tests and server time while the app runs.

### Runner X

READY after review. Runner X appears in 1/5 answers, Brand R in 2/5, Runner A in 4/5, and Runner B in 3/5. Four answers mention alternatives without naming the target model.

```json
{
  "product": {
    "productKey": "RX42",
    "brand": {
      "name": "Brand R",
      "aliases": []
    },
    "model": {
      "name": "Runner X",
      "aliases": [
        "RX Wide"
      ]
    },
    "rivals": [
      {
        "name": "Runner A",
        "aliases": []
      },
      {
        "name": "Runner B",
        "aliases": []
      }
    ],
    "topic": "Wide fit",
    "publicUrl": "https://shop.example/runner-x"
  },
  "asOf": "2026-12-17",
  "batch": {
    "schemaVersion": 1,
    "kind": "SIMULATED",
    "channel": "Example engine",
    "modelVersion": "fixture-v1",
    "question": "Which running shoes for wide feet come in EU 42 for under IDR 1,000,000 in Indonesia?",
    "market": "ID",
    "locale": "en",
    "answers": [
      {
        "attemptId": "01",
        "status": "completed",
        "capturedAt": "2026-12-17T04:00:00Z",
        "text": "Runner A has a wide option in EU 42. Runner B also offers a wide fit under the stated budget.",
        "citations": []
      },
      {
        "attemptId": "02",
        "status": "completed",
        "capturedAt": "2026-12-17T04:01:00Z",
        "text": "Runner A would be my pick for wider feet. Runner A has room in the toe box and comes in EU 42.",
        "citations": []
      },
      {
        "attemptId": "03",
        "status": "completed",
        "capturedAt": "2026-12-17T04:02:00Z",
        "text": "Look at Brand R Runner X or Runner A for wide feet in EU 42.",
        "citations": []
      },
      {
        "attemptId": "04",
        "status": "completed",
        "capturedAt": "2026-12-17T04:03:00Z",
        "text": "I would compare Runner B and Runner A. Both list wide sizes in Indonesia.",
        "citations": []
      },
      {
        "attemptId": "05",
        "status": "completed",
        "capturedAt": "2026-12-17T04:04:00Z",
        "text": "Runner B offers a wide version. Brand R Runner Y could be worth checking too.",
        "citations": []
      }
    ]
  },
  "source": {
    "pageVersion": 3,
    "facts": [
      {
        "productKey": "RX42",
        "market": "ID",
        "topic": "Wide fit",
        "status": "PUBLIC_OK",
        "validUntil": "2027-12-31",
        "statement": "Runner X has a Wide option in EU 42 in Indonesia at IDR 799,000.",
        "terms": [
          "wide",
          "extra wide",
          "lebar"
        ]
      }
    ]
  },
  "snapshot": {
    "capturedAt": "2026-12-17T05:10:00Z",
    "text": "Runner X. Road running shoe. EU sizes 39 to 44. IDR 799,000 in Indonesia. Select your size."
  },
  "review": {
    "pageVersion": 3,
    "fit": "YES",
    "fitReason": "The approved row covers running shoe width, EU size, market and price below the ceiling.",
    "relevantIds": [
      "01",
      "04",
      "05"
    ],
    "coverage": "MISSING",
    "coverageReason": "The selected page shows sizes and the price but no width information."
  }
}
```

### Desk Eight

COVERED after review. Model count 0/3 and all three answers mention competitors. The page already explains USB-C.

```json
{
  "product": {
    "productKey": "DL8",
    "brand": {
      "name": "Studio D",
      "aliases": []
    },
    "model": {
      "name": "Desk Eight",
      "aliases": []
    },
    "rivals": [
      {
        "name": "Lamp One",
        "aliases": []
      },
      {
        "name": "Desk Two",
        "aliases": []
      }
    ],
    "topic": "USB-C charging",
    "publicUrl": "https://shop.example/desk-eight"
  },
  "asOf": "2026-12-17",
  "batch": {
    "schemaVersion": 1,
    "kind": "SIMULATED",
    "channel": "Example engine",
    "modelVersion": "fixture-v1",
    "question": "Which USB-C rechargeable desk lamps under IDR 500,000 can I buy in Indonesia?",
    "market": "ID",
    "locale": "en",
    "answers": [
      {
        "attemptId": "01",
        "status": "completed",
        "capturedAt": "2026-12-17T04:00:00Z",
        "text": "Lamp One is rechargeable via USB-C and fits that budget.",
        "citations": []
      },
      {
        "attemptId": "02",
        "status": "completed",
        "capturedAt": "2026-12-17T04:01:00Z",
        "text": "Desk Two has a USB-C port and is sold below IDR 500,000.",
        "citations": []
      },
      {
        "attemptId": "03",
        "status": "completed",
        "capturedAt": "2026-12-17T04:02:00Z",
        "text": "Compare Lamp One with Desk Two for a rechargeable desk lamp.",
        "citations": []
      }
    ]
  },
  "source": {
    "pageVersion": 3,
    "facts": [
      {
        "productKey": "DL8",
        "market": "ID",
        "topic": "USB-C charging",
        "status": "PUBLIC_OK",
        "validUntil": "2027-12-31",
        "statement": "Desk Eight is a rechargeable desk lamp with USB-C charging in Indonesia at IDR 399,000.",
        "terms": [
          "USB-C",
          "Type C"
        ]
      }
    ]
  },
  "snapshot": {
    "capturedAt": "2026-12-17T05:10:00Z",
    "text": "Desk Eight is a rechargeable desk lamp with USB-C charging in Indonesia at IDR 399,000."
  },
  "review": {
    "pageVersion": 3,
    "fit": "YES",
    "fitReason": "Charging, product type, market and price all fit.",
    "relevantIds": [
      "01",
      "02"
    ],
    "coverage": "PRESENT",
    "coverageReason": "The description already explains the charging port."
  }
}
```

### Confluence template

On a test site, create a Confluence page. Add the heading **Product facts**, then insert a native table with seven columns. Copy the header and two data rows below. Use plain text cells. Keep the column names exactly as printed. A screenshot or an unrendered Markdown table cannot be parsed as a native table.

#### Product facts

| productKey | market | topic | status | validUntil | statement | terms |
| --- | --- | --- | --- | --- | --- | --- |
| RX42 | ID | Wide fit | PUBLIC_OK | 2027-12-31 | Runner X has a Wide option in EU 42 in Indonesia at IDR 799,000. | wide, extra wide, lebar |
| DL8 | ID | USB-C charging | PUBLIC_OK | 2027-12-31 | Desk Eight is a rechargeable desk lamp with USB-C charging in Indonesia at IDR 399,000. | USB-C, Type C |

#### Public page excerpts to paste separately into the app

**Runner X, first capture**

Runner X. Road running shoe. EU sizes 39 to 44. IDR 799,000 in Indonesia. Select your size.

**Runner X, after an edit**

Runner X. Road running shoe. EU sizes 39 to 44. IDR 799,000 in Indonesia. Select your size. In Indonesia, Runner X offers a Wide option in EU 42.

**Desk Eight**

Desk Eight is a rechargeable desk lamp with USB-C charging in Indonesia at IDR 399,000.

#### Editor notes

- Terms are comma-separated. Each row is scoped to one product, country and topic. Use PUBLIC_OK only for claims a reviewer is authorized to share. Use DRAFT for incomplete claims. Use ISO calendar dates in UTC.
- The source page controls the version in a connected test. The number 3 in the offline samples is only a simulated version.
- To test expiry change validUntil to yesterday. To test conflicting facts, add another active row for RX42, ID and Wide fit stating that only the standard width is offered in Indonesia. Restore the initial row after testing.
- The approval check is an editorial convention. Limit editing to authorized owners and confirm permissions before copying any statement into a project.
- The .example URLs are fictional references. The public text is supplied by the reviewer.

## 26 Test cases and results log

The following 29 cases are reference expectations. Repeat the tests in the app after implementation. Use Runner X as the starting example, except A08, which uses Desk Eight. Price or text changes require an appropriate human review.

| No. | ID | Scenario | Expected result |
| --- | --- | --- | --- |
| 1 | A01 | baseline | `READY` |
| 2 | A02 | full token and URL | `READY` |
| 3 | A02 | alias with punctuation | `READY` |
| 4 | A02 | repeated mention within one answer | `READY` |
| 5 | A02 | duplicate text needs confirmation | `INVALID_INPUT` |
| 6 | A02 | confirmed repeated text | `READY` |
| 7 | A03 | conflicting ID | `INVALID_INPUT` |
| 8 | A03 | branded question | `INVALID_INPUT` |
| 9 | A03 | cross-entity alias collision | `INVALID_INPUT` |
| 10 | A03 | partial capture | `NEED_MORE` |
| 11 | A03 | empty and refusal | `NEED_MORE` |
| 12 | A04 | exact half | `NO_SIGNAL` |
| 13 | A04 | one miss | `NO_SIGNAL` |
| 14 | A05 | stale | `VERIFY_FACT` |
| 15 | A05 | draft | `VERIFY_FACT` |
| 16 | A05 | past date | `VERIFY_FACT` |
| 17 | A05 | inclusive today | `READY` |
| 18 | A05 | wrong country | `VERIFY_FACT` |
| 19 | A05 | no evidence | `VERIFY_FACT` |
| 20 | A06 | over budget reviewed by user | `NOT_FIT` |
| 21 | A06 | missing review | `REVIEW` |
| 22 | A06 | irrelevant alternatives | `REVIEW` |
| 23 | A06 | missing excerpt | `REVIEW` |
| 24 | A06 | term override requires reason | `REVIEW` |
| 25 | A07 | synonym | `COVERED` |
| 26 | A07 | page conflicts | `CONFLICT` |
| 27 | A07 | conflicting active rows | `CONFLICT` |
| 28 | A08 | new product | `COVERED` |
| 29 | A08 | revised lamp page | `READY` |

### Product test report format

Follow matrix A01–A13 in section 18. For each attempt, record ID, status, tester, app version, test steps, actual result, evidence, and follow-up. Use `NOT RUN` until that version has been tested.

## 27 Judge guide draft

**Release draft for the team.** Publish this guide only after verifying each step on the shared build. Provide the installation link in the Devpost installation field. Remove this note, any unshipped step and any unavailable optional feature before submission.

### What to expect

A marketer can check whether a product that fits a buyer's request is missing from the answers they are testing. The app connects that observation to an approved fact and a concrete edit that a writer can review. The sample uses fictional products and synthetic answers. It does not reproduce personalized consumer chat sessions or estimate lost sales.

### Getting started

1. As a site administrator, open the installation link in the submission. Choose a test site with Jira Cloud. Use a site with both Jira and Confluence for the optional connected test. If the installer requires both, choose a site that has both. Install the app on Jira first, then connect Confluence on the same site for that test.
2. Use a disposable Jira project. A tester needs permission to browse it. To test writing, use a project where the tester can create a standard non-subtask issue, preferably one that only requires a summary and the ordinary system fields.
3. Open the project and select **Viscover** in project navigation. Authorize the app when prompted. The built-in sample and text import do not need a paid account, an API key or a public website. Creating a test issue writes to Jira. Stop at the preview if you do not want to write.

### A. Inspect the evidence

1. Select **Try sample**. Keep Runner X and the prefilled question. Choose **Check now**.
2. Verify 1 of 5 answers name Runner X, 2 name Brand R, 4 name Runner A and 3 name Runner B. Four distinct answers mention an alternative without Runner X. Select the count to see answers 01, 02, 04 and 05.
3. Open **Review evidence**. Answer 03 names the model. Select 01 and 04 as positive alternatives. Confirm the requirements and explain each fit decision using the Indonesian price, Wide option and EU 42.
4. Compare the fact reminder with the supplied excerpt. Confirm its capture time, choose **Missing** and explain the gap. Select a wording template. Keep the simulation label visible. You may stop at preview.
5. In the test project only, confirm the destination, the audience and the approved claim. Select **Create Jira issue**. Open the resulting **[DEMO]** issue. Repeating the same handoff should link to the existing visible issue.

### B. Change the outcome

Open **Review update** on the sample. Add this sentence to the original excerpt and set a current capture date.

> In Indonesia, Runner X offers a Wide option in EU 42.

Confirm **Present**. The page can be marked updated. No new copy task should be proposed. The original 1/5 observation stays unchanged. A separate run would be required to observe a new result.

### C. Use independent inputs

Create a new test product with brand **Studio D**, model **Desk Eight**, alternatives **Lamp One** and **Desk Two**, country **ID**, language **English**, key **DL8**, topic **USB-C charging**, and reference URL **https://shop.example/desk-eight**. The example address is fictional and does not need to be opened.

Choose **Import answers** and use the following question. Mark the data as simulated.

> Which USB-C rechargeable desk lamps under IDR 500,000 can I buy in Indonesia?

Enter these answers as separate observations with separate IDs and the same source, or load the `batch` object from Desk Eight in section 25, saved as a JSON file.

1. Lamp One is rechargeable via USB-C and fits that budget.
2. Desk Two has a USB-C port and is sold below IDR 500,000.
3. Compare Lamp One with Desk Two for a rechargeable desk lamp.

The target should appear in 0 of 3 answers, with three misses. Now replace answers 1 and 2 with two distinct mentions of Desk Eight and start a new check. The result should become 2/3 and **NO_SIGNAL**. You do not need a connected fact source to inspect these counts.

### D. Verify the connected workflow

1. Use a Confluence page on the same site. Follow the product facts template in section 25 and grant this tester read access. Copy its actual numeric page ID into a **new** Runner X profile. Use the product key RX42, market ID, language English, topic Wide fit, model Runner X, brand Brand R, alternatives Runner A and Runner B, and the fictional public URL https://shop.example/runner-x.
2. Load the `batch` object from Runner X in section 25, saved as a JSON file using **Import answers**, retaining the simulation label. Paste the public excerpt from section 25 and repeat the evidence review. Check that the page version comes from Confluence.
3. Before confirming the issue, change the page status from PUBLIC_OK to DRAFT and save. A fresh read must stop the handoff. Restore the original row, reload and review it again. To test a new handoff, use a fresh test project to avoid the existing sample issue.
4. If a page is unavailable, check site, page ID and access. For unsupported fields, preview first. Explicit manual export reserves this topic. On uncertainty choose **Check Jira** and ask a project administrator to reconcile. Do not create another issue.


### Cleanup

Delete your check history and test profiles in the app. Jira issues and Confluence pages are independent work items. Remove them separately under your test site's policies if desired.

## 28 Video script and Devpost description

Internal recording plan for a verified release. The presenter can leave space for clicks and shorten the recording. Use fictional data, a fresh Jira project and a real Confluence page on the same test site. Preload the profile and the approved facts table. Never show secrets, other people's data or third-party assets without permission.

| Time | Screen | Suggested narration |
| --- | --- | --- |
| 0:00-0:25 | Show the buyer's question and a plain product page. | “I need running shoes for wide feet. EU 42. Under one million rupiah. A shopper asks an AI assistant for options. We sell exactly that shoe. Would they see it?” |
| 0:25-0:55 | In Jira, choose the connected Runner X profile. Import the five example answers. Show the simulation label and click Check now. | “We built Viscover for marketing teams. Here I'm using five simulated answers so you can reproduce every step. Each answer counts once per product, even if a name repeats.” |
| 0:55-1:25 | Expand 1/5, then the four misses. Open answers 01 and 05. | “Our brand appears twice. Our actual model appears once. Four answers mention another option without Runner X. Look at this answer. It talks about width. That gives us something specific to investigate.” |
| 1:25-2:00 | Open the connected fact table and the website excerpt. | “Our product team has approved the Wide option in EU 42 for Indonesia at 799,000 rupiah. Here is the source and its version. The public page lists sizes and the price. Can you find a word about width?” |
| 2:00-2:25 | Mark two relevant alternatives. Confirm fit and missing information. | “The marketer checks every requirement. We cannot see why the model chose another shoe. We can see that a customer reading this page would have a hard time answering a simple question.” |
| 2:25-3:15 | Preview the task, select the FAQ template, approve and create one Jira issue. Open it. | “Our editor gets one precise request. Explain the Wide option beside the size selector. The brief includes the approved fact, where it came from and what to verify. The writer owns the wording. I'll confirm what will be shared and open the issue we just created.” |
| 3:15-3:45 | Paste the revised excerpt and review it. Show COVERED. | “Now the page explains the option. We can close the information gap without creating another task. The earlier observation is still one out of five. A new test is a separate question.” |
| 3:45-4:15 | Show Desk Eight with a different question and three imported answers. Change two answers to include Desk Eight and rerun. | “Here is a different product. Change the evidence and the decision changes too. This time no edit is suggested. Viscover helps a marketing team decide when a page deserves work and when to leave it alone.” |

### Devpost draft

**Tagline** · Find the product fact a buyer needs and give the editor a reason to act.

**Problem** · Teams can measure AI mentions and still struggle to decide what to change. A product fact may be approved internally but missing from the page that helps a buyer choose.

**Approach** · Viscover connects a buyer question, observed answers, a specific Confluence fact and a reviewer-supplied page excerpt. A marketer checks product fit and the meaning of the public copy. If the evidence supports an edit, they can create one traceable Jira task. The review can also stop unsupported or duplicate edits.

**How it uses Forge** · A Forge project page brings evidence into Jira. Resolvers check project access, read the selected Confluence page with the current user's permissions, recompute the decision and submit a reviewed issue. Forge storage keeps checks separate and prevents duplicate handoffs.

**Evidence** · We use clearly labeled fictional examples for reproducibility. Mention counts describe the supplied observations. We make no claim that an edit causes a change in AI recommendations or sales.

**Release review** · Demonstrate only sample and import workflows supported by the verified build. Confirm media permissions and independent access.
