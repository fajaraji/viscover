import { createForgeRuntime } from './forge-runtime.ts';
import { inspectIntegration, type IntegrationPort, type TrustedContext } from './integration.ts';
import { runWorkerCommand, type WorkerCommand } from './worker-endpoint.ts';
import type { ExperimentContext, ExperimentPolicy } from './authorization.ts';
import type { ConditionalStore } from './experiment.ts';

type Runtime = { integration: IntegrationPort; store: ConditionalStore };

/** Called only with a reviewed server-owned policy. This is not registered in the public resolver. */
export function createGd02Handlers(policy: ExperimentPolicy, runtimeFactory: () => Runtime = createForgeRuntime) {
  return {
    inspect(context: TrustedContext, pageId?: string) {
      const runtime = runtimeFactory();
      return inspectIntegration(context, runtime.integration, pageId);
    },
    worker(context: ExperimentContext, command: WorkerCommand) {
      const runtime = runtimeFactory();
      return runWorkerCommand(context, policy, projectId => runtime.integration.permissions(projectId), runtime.store, command);
    },
  };
}
