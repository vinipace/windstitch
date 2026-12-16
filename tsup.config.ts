import { transform } from '@swc/core';
import { defineConfig, Options, Plugin } from 'tsup';

/**
 * Lowers each bundle to ES5 with swc in loose mode, like the babel
 * `preset-env` loose setup tsdx 0.14 used, and converts it to CommonJS when
 * `cjs` is set (as rollup did for tsdx). tsup's built-in `target: 'es5'` uses
 * swc's spec-compliant helpers plus esbuild's CJS wrapper, which together
 * roughly double the bundle size.
 */
const es5Loose = ({ cjs }: { cjs: boolean }): Plugin => ({
  name: 'es5-loose',
  async renderChunk(code, info) {
    if (!/\.js$/.test(info.path)) return;
    const minify = Boolean(this.options.minify);
    const result = await transform(code, {
      filename: info.path,
      sourceMaps: Boolean(this.options.sourcemap),
      minify,
      jsc: {
        target: 'es5',
        loose: true,
        parser: { syntax: 'ecmascript' },
        minify: minify ? { compress: true, mangle: true } : undefined,
      },
      module: { type: cjs ? 'commonjs' : 'es6' },
    });
    return { code: result.code, map: result.map };
  },
});

// Reproduces the dist layout that tsdx 0.14 shipped, so `main`, `module` and
// `typings` keep pointing at the same files:
//   dist/windstitch.esm.js                 (module)
//   dist/windstitch.cjs.development.js
//   dist/windstitch.cjs.production.min.js
//   dist/index.js                          (main, written by scripts/build.mjs)
//   dist/*.d.ts                            (typings, from tsconfig.build.json)
const shared: Options = {
  entry: { windstitch: 'src/index.tsx' },
  outDir: 'dist',
  // esbuild bundles at es2020, then `es5Loose` lowers the result to ES5
  target: 'es2020',
  platform: 'browser',
  sourcemap: true,
  splitting: false,
  treeshake: false,
  dts: false,
  clean: false,
  // esbuild always emits ESM; `es5Loose` turns the CJS bundles into CommonJS
  format: 'esm',
};

export default defineConfig([
  {
    ...shared,
    plugins: [es5Loose({ cjs: false })],
    outExtension: () => ({ js: '.esm.js' }),
  },
  {
    ...shared,
    plugins: [es5Loose({ cjs: true })],
    outExtension: () => ({ js: '.cjs.development.js' }),
  },
  {
    ...shared,
    minify: true,
    plugins: [es5Loose({ cjs: true })],
    outExtension: () => ({ js: '.cjs.production.min.js' }),
  },
]);
