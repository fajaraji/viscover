# Draft: Forge KVS completion across function timeout

This is a draft for Atlassian support or the developer community. It has not been sent. Add app, installation or invocation identifiers only through an approved private support channel if requested.

We are testing a Forge UI resolver using `@forge/kvs` custom entities. A request is dispatched to a conditional transaction before the resolver hits its 25-second runtime limit. We need to understand whether that service request can still commit after the invocation has timed out, and how to verify the outcome without assuming that a client timeout cancels it.

1. Does a Forge invocation timeout cancel, complete, or leave indeterminate a KVS request that has already been dispatched? Is any guarantee documented for custom-entity conditional transactions specifically?
2. Is there a supported way in a development environment to pause a KVS request after dispatch and release it after the invoking function terminates, or to obtain authoritative per-request dispatch, commit and termination evidence for such a test?
3. The custom entity `get` operation is documented as strictly consistent and can return `updatedAt`. Are that timestamp and grouped invocation timeout logs based on a documented synchronized clock and ordering guarantee suitable for proving a transaction committed after a specific invocation terminated?
4. If the request outcome is indeterminate, what platform evidence conclusively establishes that the request can no longer commit, so an administrator can safely reconcile a retained reservation?
5. Is there a supported test mechanism for synchronizing two independent invocations immediately before conditional custom-entity operations, and for confirming that the service received the calls concurrently? In our tests, invocation intervals overlapped but the logged storage-call intervals did not. A persisted readiness marker alone can outlive its worker.

We observed conditional create, transitions and deletion in distinct invocations; some invocation intervals overlapped, but instrumented storage-call intervals did not. Separately, we observed a function timeout after its isolated create had already completed. We have **not** established overlapping service calls or observed a KVS request completing after invocation termination. Please distinguish a documented platform guarantee from an observed example.

References: [Forge custom entity consistency](https://developer.atlassian.com/platform/forge/storage-reference/entities/), [custom entity API and metadata](https://developer.atlassian.com/platform/forge/storage-reference/entities-api/), [custom entity transactions](https://developer.atlassian.com/platform/forge/storage-reference/entities-transactions/), and [invocation limits](https://developer.atlassian.com/platform/forge/limits-invocation/).
