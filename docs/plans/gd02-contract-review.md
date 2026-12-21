# GD-02 shared bridge contract review

Status: **v1 interface direction and attempt-ID mapping agreed by the user for both builder roles**. The review target is [`src/shared/contracts.ts`](../../src/shared/contracts.ts), including its `CONTRACT_VERSION = 1`, operation names, inputs and result types. Agreement is not evidence that the resolver implements those operations. GD-03 and the local GD-04 preparation already consume parts of this interface; neither completes GD-02.

## Boundaries carried by the draft

- Every operation returns `Result<T>` with either its successful output or a safe error. `WRITE_UNKNOWN` must allow zero retries until authorized reconciliation; the server must enforce this, not rely on the browser.
- Trusted resolver context and current permissions determine installation, project, caller and allowed actions. Client IDs, capabilities, revisions, review decisions, source data and consent are proposals to validate, not authority. Access loss must hide protected evidence.
- `startRun` distinguishes simulated Sample from independent JSON and card Import; card input carries same-question and rights confirmations. A run starts with empty review. The server creates internal IDs under PRD §13 and validates source identifiers and independent-repeat confirmations.
- The listed revision and expected-generation inputs are concurrency preconditions, not permission grants. Preview takes no reservation. Issue creation and manual handoff share a reservation; neither is enabled until the GD-02 evidence and subsequent implementation satisfy the approved plan.
- `listProducts`, `getProduct` and `deleteProduct` extend the minimum §24 table for the existing product UI; cursors are opaque and server scoped. Their presence is an interface proposal, not evidence of implemented persistence or authorization.
- Only the fail-closed capabilities resolver is currently registered in the development app. The other signatures do not establish their runtime behavior or release readiness.

## Agreed identity mapping

`Batch.answers[].attemptId` appears in imported fixture data, while PRD §13 says the server creates all internal IDs. The user agreed for both builder roles that imported attempt IDs are input references only: the server generates stored attempt IDs and returns those IDs for later review. Implementations must validate `independentRepeatIds` against the input references and map them to the server-generated attempts, and validate this behavior against the import examples and review selection. The mapping is agreed but not yet implemented or tested end to end.

## Evidence and acceptance

The local bridge-contract test checks the mock and registered resolver's fail-closed capability flags, not implementation of all operations. Agreement does not approve enabling handoffs, live writes, GD-04 completion or release.
