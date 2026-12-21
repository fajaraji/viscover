import type { ExperimentPolicy } from './authorization.ts';

/** Pass only trusted server configuration. Nothing reads from client input or .env.gd02. */
export function loadExperimentPolicy(config: Readonly<Record<string, string | undefined>>): Readonly<ExperimentPolicy> | null {
  if (config.GD02_EXPERIMENT_ENABLED !== 'true') return null;
  const fields = ['GD02_CLOUD_ID', 'GD02_INSTALL_CONTEXT', 'GD02_INSTALLATION_ID', 'GD02_PROJECT_ID', 'GD02_ENVIRONMENT_ID', 'GD02_ADMIN_ACCOUNT_ID', 'GD02_TEST_PREFIX'] as const;
  const values = fields.map(field => config[field]);
  if (values.some(value => !value || value.trim() !== value)) throw new Error('INVALID_EXPERIMENT_POLICY');
  const [cloudId, installation, installationId, projectId, environmentId, administratorAccountId, prefix] = values as string[];
  if (!/^\d+$/.test(projectId) || !/^gd02-test-[a-zA-Z0-9_-]{0,60}$/.test(prefix)) throw new Error('INVALID_EXPERIMENT_POLICY');
  return Object.freeze({ enabled: true, cloudId, installation, installationId, projectId, environmentId, administratorAccountId, prefix });
}
