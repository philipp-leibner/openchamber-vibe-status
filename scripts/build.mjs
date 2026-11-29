// Bundle the service (node platform, SDK inlined) and the panel (iife for
// the iframe). The host never compiles TypeScript; it ships as-is.
import { build } from 'esbuild';

const common = {
  bundle: true,
  sourcemap: false,
  minify: true,
  logLevel: 'warning',
};

await build({
  ...common,
  entryPoints: ['service/main.ts'],
  outfile: 'service/main.js',
  platform: 'node',
  format: 'esm',
  // The service runs under the app runtime with its own copy of nothing:
  // inline the SDK so the package folder stays self-contained.
  packages: 'bundle',
});

await build({
  ...common,
  entryPoints: ['panel/main.ts'],
  outfile: 'panel/main.js',
  platform: 'browser',
  format: 'iife',
  packages: 'bundle',
});

console.log('built service/main.js and panel/main.js');
