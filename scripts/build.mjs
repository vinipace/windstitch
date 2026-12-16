// Builds dist/ with the same file layout tsdx 0.14 produced.
// Cross-platform (CI runs on Windows too), so no shell commands.
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const run = (bin, args) =>
  execFileSync(process.execPath, [require.resolve(bin), ...args], {
    stdio: 'inherit',
  });

rmSync('dist', { recursive: true, force: true });

// 1. JS bundles (ESM + CJS development + CJS production), see tsup.config.ts
run('tsup/dist/cli-default.js', []);

// 2. One .d.ts per source module, as before
run('typescript/bin/tsc', ['-p', 'tsconfig.build.json']);

// 3. CJS entry that picks the development or production bundle
mkdirSync('dist', { recursive: true });
writeFileSync(
  'dist/index.js',
  `'use strict'

if (process.env.NODE_ENV === 'production') {
  module.exports = require('./windstitch.cjs.production.min.js')
} else {
  module.exports = require('./windstitch.cjs.development.js')
}
`
);
