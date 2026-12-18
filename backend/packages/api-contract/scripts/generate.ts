import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { renderArtifacts } from '../src/generated.js';

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const targets = {
  openapiYaml: here('../openapi.yaml'),
  sdkSource: here('../../sdk-js/src/generated.ts'),
} as const;

const artifacts = renderArtifacts();
const check = process.argv.includes('--check');
let stale = false;

for (const key of Object.keys(targets) as (keyof typeof targets)[]) {
  const file = targets[key];
  const current = existsSync(file) ? readFileSync(file, 'utf8') : undefined;
  if (current === artifacts[key]) continue;
  if (check) {
    stale = true;
    console.error(`STALE: ${file}`);
  } else {
    writeFileSync(file, artifacts[key]);
    console.log(`wrote ${file}`);
  }
}

if (check) {
  if (stale) {
    console.error(
      'Contract artefacts are out of date. Run: pnpm --filter @rentalos-website/api-contract generate',
    );
    process.exit(1);
  }
  console.log('openapi.yaml and sdk-js generated.ts are current');
}
