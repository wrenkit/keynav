import type { SizeLimitConfig } from 'size-limit';

/**
 * The only place bundle budgets live. Sizes are minified + gzipped, measured on the built
 * ESM output, with the `react` and `react-dom` peer dependencies left out.
 */
const config: SizeLimitConfig = [
  {
    name: 'core (@wrenkit/keynav/core)',
    path: 'dist/core.js',
    gzip: true,
    limit: '3600 B',
  },
  {
    name: 'root: React adapter + core (@wrenkit/keynav)',
    path: 'dist/index.js',
    gzip: true,
    limit: '5700 B',
  },
  {
    name: 'keys (@wrenkit/keynav/keys)',
    path: 'dist/keys.js',
    gzip: true,
    limit: '1 kB',
  },
  {
    name: 'spatial (@wrenkit/keynav/spatial)',
    path: 'dist/spatial.js',
    gzip: true,
    limit: '1.3 kB',
  },
  {
    name: 'typeahead (@wrenkit/keynav/typeahead)',
    path: 'dist/typeahead.js',
    gzip: true,
    limit: '550 B',
  },
  {
    name: 'selection (@wrenkit/keynav/selection)',
    path: 'dist/selection.js',
    gzip: true,
    limit: '1200 B',
  },
];

export default config;
