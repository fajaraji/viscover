import { forgeIntegrationPort } from './forge-integration.ts';
import { forgeExperimentStore } from './forge-store.ts';
import type { RecordState } from './experiment.ts';

/** Inject actual SDK exports at the entry point; nothing here loads SDKs or calls a service. */
type ApiModule = Parameters<typeof forgeIntegrationPort>[0];
type Route = Parameters<typeof forgeIntegrationPort>[1];
type Kvs = Parameters<typeof forgeExperimentStore>[0];
type Filter = { and(attribute: string, condition: unknown): Filter };
export type ForgeSdkBindings = { asUser(): ApiModule; route: Route; kvs: Kvs; Filter: new () => Filter; FilterConditions: { equalTo(value: string | number): unknown }; isConditionFailure(error: unknown): boolean };

export function wireForgeSdk(sdk: ForgeSdkBindings) {
  return {
    integration: forgeIntegrationPort(sdk.asUser(), sdk.route),
    store: forgeExperimentStore(sdk.kvs, (expected: RecordState) => new sdk.Filter()
      .and('revision', sdk.FilterConditions.equalTo(expected.revision))
      .and('state', sdk.FilterConditions.equalTo(expected.state))
      .and('owner', sdk.FilterConditions.equalTo(expected.owner)), sdk.isConditionFailure),
  };
}
