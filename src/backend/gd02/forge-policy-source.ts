import { loadExperimentPolicy } from './server-policy.ts';

/** Review-only server entry point. Never expose the returned policy to a client. */
export function policyFromForgeEnvironment() {
  return loadExperimentPolicy(process.env);
}
