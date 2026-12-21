import { makeResolver } from '@forge/resolver';
import { getCapabilities } from './capabilities.ts';

type Definitions = { getCapabilities: () => ReturnType<typeof getCapabilities> };
export const handler = makeResolver<Definitions>({ getCapabilities: () => getCapabilities() });
