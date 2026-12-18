// Bundles the app into dist/. Workspace packages (TypeScript source) are bundled in;
// npm dependencies stay external. Decorator metadata is not emitted, so providers use explicit @Inject().
import pkg from './package.json' with { type: 'json' };
import { build } from 'esbuild';

const external = Object.keys({ ...pkg.dependencies }).filter(
  (n) => !n.startsWith('@rentalos-website/'),
);

await build({
  entryPoints: ['src/main.ts'],
  outdir: 'dist',
  bundle: true,
  platform: 'node',
  target: 'node24',
  format: 'esm',
  sourcemap: true,
  external,
  tsconfig: 'tsconfig.json',
  banner: {
    js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);",
  },
});
