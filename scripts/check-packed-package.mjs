// Builds the library and checks that the packed tarball is complete.
//
//   node scripts/check-packed-package.mjs --build
//       The `prepack` hook. Builds the library (all build output goes to stderr, so
//       `npm pack --json` still prints valid JSON), packs a temporary tarball with lifecycle
//       scripts off, and checks it. A failed build stops packing.
//   node scripts/check-packed-package.mjs <tarball>
//       Checks an existing tarball without rebuilding.
//   node scripts/check-packed-package.mjs --changeset-pack-dir <dir>
//       Finds the one package tarball in the `changeset-pack-*` directories under <dir> (the
//       Changesets pack action writes there, under $RUNNER_TEMP) and checks it. Fails when there
//       is none or more than one.
//
// A tarball passes when every file that `main`, `module`, `types`, `exports` and
// `typesVersions` name is in it and is not empty, every relative import, re-export, require and
// reference in its JavaScript and declaration files resolves to a non-empty file in it, and each
// of the eight entry points loads from the extracted package as an ES module and as CommonJS.
import { spawn } from 'node:child_process';
import {
  mkdir,
  mkdtemp,
  readdir,
  rename,
  readFile,
  rm,
  stat,
  symlink,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, posix, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

/** The public entry points, as subpaths of the package name. */
const ENTRY_SUBPATHS = [
  '.',
  './core',
  './keys',
  './spatial',
  './typeahead',
  './selection',
  './trap',
  './use-focus-trap',
];

/** Packages the entry points import, resolved from this repository's installation. */
const PEER_PACKAGES = ['react', 'react-dom', 'scheduler'];

const CHANGESET_PACK_PREFIX = 'changeset-pack-';

const JAVASCRIPT_PATTERN = /\.(?:js|cjs|mjs)$/;
const DECLARATION_PATTERN = /\.d\.(?:ts|cts|mts)$/;

/** Relative specifiers in static imports and re-exports, side-effect imports, dynamic imports and requires. */
const SPECIFIER_PATTERNS = [
  /\b(?:import|export)\b[^'"`;]*?\bfrom\s*['"](\.{1,2}\/[^'"]+)['"]/g,
  /\bimport\s*['"](\.{1,2}\/[^'"]+)['"]/g,
  /\bimport\s*\(\s*['"](\.{1,2}\/[^'"]+)['"]\s*\)/g,
  /\brequire\s*\(\s*['"](\.{1,2}\/[^'"]+)['"]\s*\)/g,
];
const REFERENCE_PATH_PATTERN = /\/\/\/\s*<reference\s+path\s*=\s*['"]([^'"]+)['"]/g;

/** How a specifier written in a declaration file maps to the declaration file it names. */
const DECLARATION_FOR_EXTENSION = [
  ['.js', '.d.ts'],
  ['.cjs', '.d.cts'],
  ['.mjs', '.d.mts'],
];

class CheckError extends Error {}

function run(command, args, options = {}) {
  return new Promise((resolvePromise) => {
    const child = spawn(command, args, { cwd: ROOT, ...options });
    let stdout = '';
    let stderr = '';
    child.stdout?.on('data', (chunk) => {
      stdout += chunk;
    });
    child.stderr?.on('data', (chunk) => {
      stderr += chunk;
    });
    child.on('error', (error) => {
      resolvePromise({ status: 1, stdout, stderr: stderr + error.message });
    });
    child.on('close', (status) => {
      resolvePromise({ status: status ?? 1, stdout, stderr });
    });
  });
}

async function exists(path) {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

/** Every string in a nested exports or typesVersions value. */
function collectStrings(value, found) {
  if (typeof value === 'string') {
    found.push(value);
  } else if (Array.isArray(value)) {
    for (const item of value) {
      collectStrings(item, found);
    }
  } else if (value !== null && typeof value === 'object') {
    for (const item of Object.values(value)) {
      collectStrings(item, found);
    }
  }
  return found;
}

/** Package-relative paths named by the manifest's entry fields. */
function manifestFiles(manifest) {
  const named = collectStrings(
    [
      manifest.main,
      manifest.module,
      manifest.types,
      manifest.exports,
      manifest.typesVersions,
    ],
    [],
  );
  return [...new Set(named.map((path) => posix.normalize(path.replace(/^\.\//, ''))))];
}

async function listFiles(directory, prefix = '') {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const relative = prefix === '' ? entry.name : `${prefix}/${entry.name}`;
    if (entry.isDirectory()) {
      files.push(...(await listFiles(join(directory, entry.name), relative)));
    } else {
      files.push(relative);
    }
  }
  return files;
}

/** The files a relative specifier in `from` may name, in resolution order. */
function resolutionCandidates(from, specifier, isDeclaration) {
  const target = posix.normalize(posix.join(posix.dirname(from), specifier));
  const candidates = [target];
  if (isDeclaration) {
    for (const [extension, declaration] of DECLARATION_FOR_EXTENSION) {
      if (target.endsWith(extension)) {
        candidates.push(target.slice(0, -extension.length) + declaration);
      }
    }
    if (!/\.[cm]?[jt]s$/.test(target)) {
      candidates.push(`${target}.d.ts`, `${target}.d.cts`, `${target}.d.mts`);
    }
  } else if (!/\.[cm]?js$/.test(target)) {
    candidates.push(`${target}.js`, `${target}.cjs`, `${target}.mjs`);
  }
  return candidates;
}

function relativeSpecifiers(source, isDeclaration) {
  const specifiers = [];
  for (const pattern of SPECIFIER_PATTERNS) {
    for (const match of source.matchAll(pattern)) {
      specifiers.push(match[1]);
    }
  }
  if (isDeclaration) {
    for (const match of source.matchAll(REFERENCE_PATH_PATTERN)) {
      specifiers.push(`./${match[1].replace(/^\.\//, '')}`);
    }
  }
  return specifiers;
}

/** Problems with the files of an extracted package directory. */
async function fileProblems(packageDirectory, manifest) {
  const problems = [];
  const sizes = new Map();
  for (const file of await listFiles(packageDirectory)) {
    sizes.set(file, (await stat(join(packageDirectory, file))).size);
  }

  const checked = new Set();
  const pending = [];
  for (const file of manifestFiles(manifest)) {
    if (!sizes.has(file)) {
      problems.push(`${file} is named by package.json but is missing from the tarball`);
    } else if (sizes.get(file) === 0) {
      problems.push(`${file} is empty in the tarball`);
    } else {
      pending.push(file);
    }
  }

  while (pending.length > 0) {
    const file = pending.pop();
    if (checked.has(file)) {
      continue;
    }
    checked.add(file);
    const isDeclaration = DECLARATION_PATTERN.test(file);
    if (!isDeclaration && !JAVASCRIPT_PATTERN.test(file)) {
      continue;
    }
    const source = await readFile(join(packageDirectory, file), 'utf8');
    for (const specifier of relativeSpecifiers(source, isDeclaration)) {
      const candidates = resolutionCandidates(file, specifier, isDeclaration);
      if (candidates.some((candidate) => candidate.startsWith('../'))) {
        problems.push(`${file} imports ${specifier}, which is outside the package`);
        continue;
      }
      const resolved = candidates.find((candidate) => sizes.has(candidate));
      if (resolved === undefined) {
        problems.push(
          `${file} imports ${specifier}, but ${candidates.join(' or ')} is missing from the tarball`,
        );
      } else if (sizes.get(resolved) === 0) {
        problems.push(
          `${file} imports ${specifier}, but ${resolved} is empty in the tarball`,
        );
      } else {
        pending.push(resolved);
      }
    }
  }
  return problems;
}

/** Loads every entry point of the extracted package as an ES module and as CommonJS. */
async function loadProblems(consumerDirectory, manifest) {
  const problems = [];
  for (const subpath of ENTRY_SUBPATHS) {
    const specifier =
      subpath === '.' ? manifest.name : `${manifest.name}/${subpath.slice(2)}`;
    const esm = await run(
      process.execPath,
      ['--input-type=module', '-e', `await import(${JSON.stringify(specifier)})`],
      { cwd: consumerDirectory },
    );
    if (esm.status !== 0) {
      problems.push(
        `import('${specifier}') failed: ${esm.stderr.trim().split('\n')[0]}`,
      );
    }
    const cjs = await run(
      process.execPath,
      ['-e', `require(${JSON.stringify(specifier)})`],
      { cwd: consumerDirectory },
    );
    if (cjs.status !== 0) {
      problems.push(
        `require('${specifier}') failed: ${cjs.stderr.trim().split('\n')[0]}`,
      );
    }
  }
  return problems;
}

/** Extracts a tarball into a temporary directory and returns every problem found in it. */
export async function checkTarball(tarball) {
  const absolute = resolve(tarball);
  if (!(await exists(absolute))) {
    throw new CheckError(`The tarball ${tarball} does not exist.`);
  }
  const work = await mkdtemp(join(tmpdir(), 'keynav-check-packed-'));
  try {
    // The package is extracted straight into a consumer's node_modules, so its entry points
    // resolve the peer packages linked next to it.
    const consumer = join(work, 'consumer');
    const scope = join(consumer, 'node_modules', '@wrenkit');
    await mkdir(scope, { recursive: true });
    const extracted = join(work, 'extracted');
    await mkdir(extracted);
    const untar = await run('tar', ['-xzf', absolute, '-C', extracted]);
    if (untar.status !== 0) {
      throw new CheckError(`Could not extract ${tarball}: ${untar.stderr.trim()}`);
    }
    const packageDirectory = join(scope, 'keynav');
    if (await exists(join(extracted, 'package'))) {
      await rename(join(extracted, 'package'), packageDirectory);
    }
    const manifestPath = join(packageDirectory, 'package.json');
    if (!(await exists(manifestPath))) {
      throw new CheckError(`${tarball} has no package/package.json.`);
    }
    const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));

    for (const peer of PEER_PACKAGES) {
      const source = join(ROOT, 'node_modules', peer);
      if (await exists(source)) {
        await symlink(source, join(consumer, 'node_modules', peer), 'dir');
      }
    }
    const problems = [
      ...(await fileProblems(packageDirectory, manifest)),
      ...(await loadProblems(consumer, manifest)),
    ];
    return { manifest, problems };
  } finally {
    await rm(work, { recursive: true, force: true });
  }
}

async function reportTarball(tarball) {
  const { manifest, problems } = await checkTarball(tarball);
  if (problems.length > 0) {
    console.error(`The packed package ${tarball} is incomplete:`);
    for (const problem of problems) {
      console.error(`- ${problem}`);
    }
    return 1;
  }
  console.error(
    `The packed package ${manifest.name}@${manifest.version} is complete (${tarball}).`,
  );
  return 0;
}

/** Builds the library, sending everything the build prints to stderr. */
async function build() {
  const result = await run('npm', ['run', 'build']);
  process.stderr.write(result.stdout);
  process.stderr.write(result.stderr);
  if (result.status !== 0) {
    console.error('The build failed, so the package is not packed.');
    return false;
  }
  return true;
}

function environmentWithoutDryRun() {
  return Object.fromEntries(
    Object.entries(process.env).filter(
      ([name]) => name.toLowerCase() !== 'npm_config_dry_run',
    ),
  );
}

async function buildAndCheck() {
  if (!(await build())) {
    return 1;
  }
  const directory = await mkdtemp(join(tmpdir(), 'keynav-prepack-'));
  try {
    // Lifecycle scripts are off only for this temporary tarball, so this hook does not run again.
    // `npm pack --dry-run` sets npm_config_dry_run for lifecycle scripts, which would stop this
    // temporary tarball from being written, so the dry run is turned off for it explicitly.
    const packed = await run(
      'npm',
      [
        'pack',
        '--dry-run=false',
        '--ignore-scripts',
        '--json',
        '--pack-destination',
        directory,
      ],
      { env: environmentWithoutDryRun() },
    );
    if (packed.status !== 0) {
      console.error(`npm pack failed: ${packed.stderr.trim()}`);
      return 1;
    }
    const [{ filename }] = JSON.parse(packed.stdout);
    return await reportTarball(join(directory, filename));
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

/** Every .tgz file below a directory. */
async function findTarballs(directory) {
  const found = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      found.push(...(await findTarballs(path)));
    } else if (entry.name.endsWith('.tgz')) {
      found.push(path);
    }
  }
  return found;
}

async function checkChangesetPack(runnerTemp) {
  const tarballs = [];
  const entries = (await exists(runnerTemp))
    ? await readdir(runnerTemp, { withFileTypes: true })
    : [];
  for (const entry of entries) {
    if (entry.isDirectory() && entry.name.startsWith(CHANGESET_PACK_PREFIX)) {
      tarballs.push(...(await findTarballs(join(runnerTemp, entry.name))));
    }
  }
  if (tarballs.length === 0) {
    console.error(
      `Found no package tarball in the ${CHANGESET_PACK_PREFIX}* directories under ${runnerTemp}.`,
    );
    return 1;
  }
  if (tarballs.length > 1) {
    console.error(
      `Found ${tarballs.length} package tarballs in the ${CHANGESET_PACK_PREFIX}* directories under ${runnerTemp}, expected exactly one:\n${tarballs.join('\n')}`,
    );
    return 1;
  }
  return reportTarball(tarballs[0]);
}

function usage() {
  console.error(
    'Usage: node scripts/check-packed-package.mjs --build | <tarball> | --changeset-pack-dir <dir>',
  );
  return 2;
}

async function main(args) {
  if (args.length === 1 && args[0] === '--build') {
    return buildAndCheck();
  }
  if (args.length === 2 && args[0] === '--changeset-pack-dir') {
    return checkChangesetPack(args[1]);
  }
  if (args.length === 1 && !args[0].startsWith('-')) {
    return reportTarball(args[0]);
  }
  return usage();
}

if (
  process.argv[1] !== undefined &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main(process.argv.slice(2)).then(
    (status) => {
      process.exitCode = status;
    },
    (error) => {
      console.error(error instanceof CheckError ? error.message : error);
      process.exitCode = error instanceof CheckError ? 1 : 2;
    },
  );
}
