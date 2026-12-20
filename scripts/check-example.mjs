import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Type-checks the StackBlitz example against the local build of the package, and checks that the
 * PhotoGrid example in the README compiles when it is copied into the example.
 *
 * Run it after `npm run build`: the example resolves `@wrenkit/keynav` to `dist/`.
 */

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const EXAMPLE_DIR = path.join(ROOT, 'examples', 'stackblitz');
const EXAMPLE_SRC = path.join(EXAMPLE_DIR, 'src');
const README = path.join(ROOT, 'README.md');
const README_COPY = path.join(EXAMPLE_SRC, 'ReadmeExample.tsx');
const BUILT_TYPES = path.join(ROOT, 'dist', 'index.d.ts');
const TSC = path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc');

/** The fence language of the README example. */
const EXAMPLE_FENCE = '```tsx';
const FENCE_END = '```';

let failed = false;

function fail(message) {
  failed = true;
  console.error(`check-example: ${message}`);
}

/** The code of the first ```tsx block in the README, or null when there is none. */
function readReadmeExample() {
  const lines = readFileSync(README, 'utf8').split('\n');
  const start = lines.indexOf(EXAMPLE_FENCE);
  if (start === -1) return null;
  const end = lines.indexOf(FENCE_END, start + 1);
  return end === -1 ? null : `${lines.slice(start + 1, end).join('\n')}\n`;
}

function typecheck() {
  const result = spawnSync(process.execPath, [TSC, '-p', EXAMPLE_DIR, '--noEmit'], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  return { ok: result.status === 0, output: `${result.stdout}${result.stderr}` };
}

if (!existsSync(BUILT_TYPES)) {
  fail('dist/index.d.ts is missing. Run `npm run build` first.');
} else if (!existsSync(EXAMPLE_SRC)) {
  fail('examples/stackblitz/src is missing.');
} else {
  const example = typecheck();
  if (example.ok) console.log('check-example: the StackBlitz example type-checks.');
  else fail(`the StackBlitz example does not type-check:\n${example.output}`);

  const readmeExample = readReadmeExample();
  if (readmeExample === null) {
    fail('README.md has no ```tsx example.');
  } else {
    writeFileSync(README_COPY, readmeExample);
    try {
      const copied = typecheck();
      if (copied.ok)
        console.log('check-example: the README example compiles in the example app.');
      else
        fail(
          `the README example does not compile in the example app:\n${copied.output}`,
        );
    } finally {
      rmSync(README_COPY, { force: true });
    }
  }
}

process.exitCode = failed ? 1 : 0;
