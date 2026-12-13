import { defineConfig, type Options } from 'tsup';

const sharedOptions: Options = {
  format: ['esm', 'cjs'],
  dts: true,
  tsconfig: 'tsconfig.build.json',
  sourcemap: false,
  target: 'es2022',
};

/** Package root. Components and hooks may need client-only APIs, so only this entry carries the directive. */
const reactOptions: Options = {
  ...sharedOptions,
  entry: { index: 'src/react/index.ts' },
  clean: true,
  banner: { js: '"use client";' },
};

/** The React hook entry: it uses hooks, so it carries the directive like the package root. */
const reactEntryOptions: Options = {
  ...sharedOptions,
  entry: { 'use-focus-trap': 'src/use-focus-trap/index.ts' },
  clean: false,
  banner: { js: '"use client";' },
};

/** Framework-agnostic subpaths. They must stay free of the "use client" directive. */
const frameworkAgnosticOptions: Options = {
  ...sharedOptions,
  entry: {
    core: 'src/core/index.ts',
    keys: 'src/keys/index.ts',
    spatial: 'src/spatial/index.ts',
    typeahead: 'src/typeahead/index.ts',
    selection: 'src/selection/index.ts',
    trap: 'src/trap/index.ts',
  },
  clean: false,
};

export default defineConfig([
  reactOptions,
  reactEntryOptions,
  frameworkAgnosticOptions,
]);
