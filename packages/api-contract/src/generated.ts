import { stringify } from 'yaml';
import { generateSdk } from './codegen.js';
import { buildOpenApi } from './openapi.js';
import { routes } from './routes.js';

/** Contract version. Bump on a contract change that clients must know about. */
export const CONTRACT_VERSION = '0.1.0';

/** The two derived artefacts, as text. Used by the generate script and the freshness test. */
export function renderArtifacts(): { openapiYaml: string; sdkSource: string } {
  const doc = buildOpenApi(routes, {
    title: 'RentalOS website API',
    version: CONTRACT_VERSION,
    description:
      'Contract-first API of the RentalOS website (generated from packages/api-contract).',
  });
  return { openapiYaml: stringify(doc), sdkSource: generateSdk(routes) };
}
