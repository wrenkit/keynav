/**
 * Measures the runtime cost of the core operations and writes `.storybook/manager/reports/performance.json`,
 * which the Storybook Performance panel reads. Run it with `npm run bench`.
 *
 * The benchmark entry is TypeScript that imports the library source through the path aliases, so
 * esbuild bundles it first. It runs in jsdom, because the focus trap needs a DOM.
 */
import { build } from 'esbuild';
import { mkdir, writeFile } from 'node:fs/promises';
import { cpus } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const BUNDLE = resolve(ROOT, 'node_modules/.cache/keynav-benchmark/entry.mjs');
const REPORT = resolve(ROOT, '.storybook/manager/reports/performance.json');

await mkdir(dirname(BUNDLE), { recursive: true });
await build({
  entryPoints: [resolve(ROOT, 'scripts/benchmark/entry.ts')],
  bundle: true,
  platform: 'node',
  format: 'esm',
  outfile: BUNDLE,
  tsconfig: resolve(ROOT, 'tsconfig.json'),
  external: ['jsdom'],
  banner: {
    js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);",
  },
  logLevel: 'warning',
});

const { runBenchmarks } = await import(pathToFileURL(BUNDLE).href);
const results = runBenchmarks();

const report = {
  generatedAt: new Date().toISOString(),
  command: 'npm run bench',
  environment: {
    node: process.version,
    platform: `${process.platform} ${process.arch}`,
    cpu: cpus()[0]?.model ?? 'unknown',
  },
  method:
    'Median of 15 timed batches after 3 warmup batches; each batch times many calls together.',
  results,
};

await mkdir(dirname(REPORT), { recursive: true });
await writeFile(REPORT, `${JSON.stringify(report, null, 2)}\n`);

for (const result of results) {
  console.log(
    `${result.name.padEnd(24)} ${String(result.medianNsPerOp).padStart(10)} ns/op  ${result.opsPerSecond.toLocaleString('en-US')} ops/s`,
  );
}
console.log(`Wrote ${REPORT}`);
