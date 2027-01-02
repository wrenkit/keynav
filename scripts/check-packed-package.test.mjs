// Tests for check-packed-package.mjs: the check that `prepack` runs, which builds the library
// and rejects a tarball that misses built files, and the check of an existing tarball.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import {
  copyFile,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SCRIPT = join(ROOT, 'scripts/check-packed-package.mjs');

/** Runs a command and never throws on a non-zero exit. */
async function run(command, args, options = {}) {
  try {
    const { stdout, stderr } = await execFileAsync(command, args, {
      maxBuffer: 64 * 1024 * 1024,
      ...options,
    });
    return { status: 0, stdout, stderr };
  } catch (error) {
    return {
      status: typeof error.code === 'number' ? error.code : 1,
      stdout: error.stdout ?? '',
      stderr: error.stderr ?? String(error.message),
    };
  }
}

function runCheck(args, options = {}) {
  return run(process.execPath, [SCRIPT, ...args], options);
}

async function withTempDir(prefix, body) {
  const directory = await mkdtemp(join(tmpdir(), prefix));
  try {
    return await body(directory);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

/** Packs the built library without lifecycle scripts and returns the tarball path. */
async function packLibrary(directory) {
  const { stdout } = await execFileAsync(
    'npm',
    ['pack', '--ignore-scripts', '--json', '--pack-destination', directory],
    { cwd: ROOT },
  );
  const [{ filename }] = JSON.parse(stdout);
  return join(directory, filename);
}

/** Extracts a tarball, lets the caller change the extracted package, and packs it again. */
async function repack(tarball, directory, name, change) {
  const extracted = join(directory, `extracted-${name}`);
  await mkdir(extracted);
  await execFileAsync('tar', ['-xzf', tarball, '-C', extracted]);
  await change(join(extracted, 'package'));
  const output = join(directory, `${name}.tgz`);
  await execFileAsync('tar', ['-czf', output, '-C', extracted, 'package']);
  return output;
}

async function listTarball(tarball) {
  const { stdout } = await execFileAsync('tar', ['-tzf', tarball]);
  return stdout.split('\n').filter(Boolean);
}

let builtTarball;
let sharedDirectory;

test.before(async () => {
  sharedDirectory = await mkdtemp(join(tmpdir(), 'keynav-packed-'));
  await execFileAsync('npm', ['run', 'build'], { cwd: ROOT });
  builtTarball = await packLibrary(sharedDirectory);
});

test.after(async () => {
  await rm(sharedDirectory, { recursive: true, force: true });
});

test('the tarball of the built library passes, and the check names the package', async () => {
  const result = await runCheck([builtTarball]);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout + result.stderr, /@wrenkit\/keynav/);
});

test('the published 0.1.2 contents (package.json, README.md and LICENSE only) are rejected', async () => {
  const tarball = await repack(
    builtTarball,
    sharedDirectory,
    'like-0-1-2',
    async (pkg) => {
      for (const entry of await readdir(pkg)) {
        if (!['package.json', 'README.md', 'LICENSE'].includes(entry)) {
          await rm(join(pkg, entry), { recursive: true, force: true });
        }
      }
    },
  );
  assert.deepEqual(
    (await listTarball(tarball)).filter((path) => !path.endsWith('/')).sort(),
    ['package/LICENSE', 'package/README.md', 'package/package.json'],
  );
  const result = await runCheck([tarball]);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /dist\/index\.(js|cjs|d\.ts)/);
});

const REMOVED_FILES = [
  ['a missing root entry file', 'dist/index.js', /dist\/index\.js/],
  ['a missing root CommonJS entry file', 'dist/index.cjs', /dist\/index\.cjs/],
  ['a missing subpath entry file', 'dist/core.js', /dist\/core\.js/],
  ['a missing subpath CommonJS entry file', 'dist/trap.cjs', /dist\/trap\.cjs/],
  ['a missing type declaration', 'dist/index.d.ts', /dist\/index\.d\.ts/],
  ['a missing CommonJS type declaration', 'dist/keys.d.cts', /dist\/keys\.d\.cts/],
];

for (const [label, file, pattern] of REMOVED_FILES) {
  test(`${label} is rejected and named`, async () => {
    const tarball = await repack(
      builtTarball,
      sharedDirectory,
      file.replace(/\W/g, '-'),
      (pkg) => rm(join(pkg, file)),
    );
    const result = await runCheck([tarball]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, pattern);
  });
}

/** A shared chunk that an entry imports but that no manifest field names. */
async function findSharedChunk() {
  const files = (await listTarball(builtTarball)).map((path) =>
    path.replace(/^package\//, ''),
  );
  const manifest = JSON.parse(
    (await execFileAsync('tar', ['-xOzf', builtTarball, 'package/package.json']))
      .stdout,
  );
  const named = JSON.stringify([
    manifest.main,
    manifest.module,
    manifest.types,
    manifest.exports,
    manifest.typesVersions,
  ]);
  const chunk = files.find(
    (file) => /^dist\/chunk-[^/]+\.js$/.test(file) && !named.includes(file),
  );
  assert.ok(chunk, 'the build has a shared chunk');
  return chunk;
}

test('a missing shared chunk is rejected and named', async () => {
  const chunk = await findSharedChunk();
  const tarball = await repack(builtTarball, sharedDirectory, 'no-chunk', (pkg) =>
    rm(join(pkg, chunk)),
  );
  const result = await runCheck([tarball]);
  assert.notEqual(result.status, 0);
  assert.ok(result.stderr.includes(chunk), result.stderr);
});

test('a missing shared declaration file is rejected and named', async () => {
  const files = (await listTarball(builtTarball)).map((path) =>
    path.replace(/^package\//, ''),
  );
  const shared = files.find((file) => /^dist\/types-[^/]+\.d\.ts$/.test(file));
  assert.ok(shared, 'the build has a shared declaration file');
  const tarball = await repack(builtTarball, sharedDirectory, 'no-shared-dts', (pkg) =>
    rm(join(pkg, shared)),
  );
  const result = await runCheck([tarball]);
  assert.notEqual(result.status, 0);
  assert.ok(result.stderr.includes(shared), result.stderr);
});

test('an empty entry file is rejected and named', async () => {
  const tarball = await repack(builtTarball, sharedDirectory, 'empty', (pkg) =>
    writeFile(join(pkg, 'dist/spatial.js'), ''),
  );
  const result = await runCheck([tarball]);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /dist\/spatial\.js/);
  assert.match(result.stderr, /empty/);
});

test('a file present locally but excluded from the tarball is rejected', async () => {
  await withTempDir('keynav-excluded-', async (directory) => {
    // The manifest of the packed copy points at a file that the tarball does not carry, while
    // the same file exists next to the project that packed it.
    const tarball = await repack(builtTarball, directory, 'excluded', async (pkg) => {
      const manifest = JSON.parse(await readFile(join(pkg, 'package.json'), 'utf8'));
      manifest.exports['./keys'].import.default = './dist/keys-excluded.js';
      await writeFile(join(pkg, 'package.json'), JSON.stringify(manifest, null, 2));
    });
    await writeFile(
      join(directory, 'keys-excluded.js'),
      'export const present = true;\n',
    );
    const result = await runCheck([tarball]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /dist\/keys-excluded\.js/);
  });
});

test('a tarball path that does not exist fails', async () => {
  const result = await runCheck([join(sharedDirectory, 'missing.tgz')]);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /missing\.tgz/);
});

test('no arguments, or unknown arguments, fail with exit code 2', async () => {
  assert.equal((await runCheck([])).status, 2);
  assert.equal((await runCheck(['--nope'])).status, 2);
});

/** Copies the checker and a manifest into a project whose build script is the given command. */
async function makeProject(directory, buildScript) {
  await mkdir(join(directory, 'scripts'));
  await copyFile(SCRIPT, join(directory, 'scripts/check-packed-package.mjs'));
  const manifest = JSON.parse(await readFile(join(ROOT, 'package.json'), 'utf8'));
  await writeFile(
    join(directory, 'package.json'),
    JSON.stringify(
      {
        ...manifest,
        scripts: { prepack: manifest.scripts.prepack, build: buildScript },
      },
      null,
      2,
    ),
  );
  await copyFile(join(ROOT, 'README.md'), join(directory, 'README.md'));
  await copyFile(join(ROOT, 'LICENSE'), join(directory, 'LICENSE'));
}

test('--build fails, and packs nothing, when the build fails', async () => {
  await withTempDir('keynav-build-fails-', async (directory) => {
    await makeProject(
      directory,
      "node -e \"console.log('build stdout'); console.error('build broke'); process.exit(3)\"",
    );
    const result = await run(
      process.execPath,
      ['scripts/check-packed-package.mjs', '--build'],
      {
        cwd: directory,
      },
    );
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /build broke/);
    assert.equal(result.stdout, '');
    assert.deepEqual((await readdir(directory)).sort(), [
      'LICENSE',
      'README.md',
      'package.json',
      'scripts',
    ]);
  });
});

test('--build sends all build output to stderr, so npm pack --json stays parseable', async () => {
  await withTempDir('keynav-build-output-', async (directory) => {
    // A stand-in build that writes to both streams and produces the real dist.
    await makeProject(
      directory,
      `node -e "console.log('build stdout line'); console.error('build stderr line')" && node -e "require('fs').cpSync(process.argv[1], 'dist', { recursive: true })" ${JSON.stringify(join(ROOT, 'dist'))}`,
    );
    await symlink(join(ROOT, 'node_modules'), join(directory, 'node_modules'), 'dir');
    const packed = await run(
      'npm',
      ['pack', '--json', '--pack-destination', directory],
      {
        cwd: directory,
        env: { ...process.env, npm_config_ignore_scripts: 'false' },
      },
    );
    assert.equal(packed.status, 0, packed.stderr);
    const [{ filename, files }] = JSON.parse(packed.stdout);
    assert.ok(files.some(({ path }) => path === 'dist/index.js'));
    assert.match(packed.stderr, /build stdout line/);
    assert.match(packed.stderr, /build stderr line/);
    const checked = await runCheck([join(directory, filename)]);
    assert.equal(checked.status, 0, checked.stderr);
  });
});

test('the Changesets pack directory mode checks the one tarball under changeset-pack-*', async () => {
  await withTempDir('keynav-runner-temp-', async (runnerTemp) => {
    const packages = join(runnerTemp, 'changeset-pack-1767350000000', 'packages');
    await mkdir(packages, { recursive: true });
    await copyFile(builtTarball, join(packages, 'wrenkit-keynav-0.1.3.tgz'));
    await writeFile(
      join(runnerTemp, 'changeset-pack-1767350000000', 'publish-plan.json'),
      '{}',
    );
    const result = await runCheck(['--changeset-pack-dir', runnerTemp]);
    assert.equal(result.status, 0, result.stderr);
  });
});

test('the Changesets pack directory mode fails when there is no tarball', async () => {
  await withTempDir('keynav-runner-temp-', async (runnerTemp) => {
    await mkdir(join(runnerTemp, 'changeset-pack-1', 'packages'), { recursive: true });
    const result = await runCheck(['--changeset-pack-dir', runnerTemp]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /no package tarball/i);
  });
  await withTempDir('keynav-runner-temp-', async (runnerTemp) => {
    const result = await runCheck(['--changeset-pack-dir', runnerTemp]);
    assert.notEqual(result.status, 0);
  });
});

test('the Changesets pack directory mode fails when there is more than one tarball', async () => {
  await withTempDir('keynav-runner-temp-', async (runnerTemp) => {
    const first = join(runnerTemp, 'changeset-pack-1', 'packages');
    const second = join(runnerTemp, 'changeset-pack-2', 'packages');
    await mkdir(first, { recursive: true });
    await mkdir(second, { recursive: true });
    await copyFile(builtTarball, join(first, 'wrenkit-keynav-0.1.3.tgz'));
    await copyFile(builtTarball, join(second, 'wrenkit-keynav-0.1.3.tgz'));
    const result = await runCheck(['--changeset-pack-dir', runnerTemp]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /2/);
  });
});

test('the Changesets pack directory mode rejects an incomplete tarball', async () => {
  const broken = await repack(builtTarball, sharedDirectory, 'ci-broken', (pkg) =>
    rm(join(pkg, 'dist'), { recursive: true }),
  );
  await withTempDir('keynav-runner-temp-', async (runnerTemp) => {
    const packages = join(runnerTemp, 'changeset-pack-1', 'packages');
    await mkdir(packages, { recursive: true });
    await copyFile(broken, join(packages, 'wrenkit-keynav-0.1.3.tgz'));
    const result = await runCheck(['--changeset-pack-dir', runnerTemp]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /dist\//);
  });
});

test('--build works inside npm pack --dry-run, which runs lifecycle scripts with dry-run on', async () => {
  await withTempDir('keynav-dry-run-', async (directory) => {
    await makeProject(
      directory,
      `node -e "require('fs').cpSync(process.argv[1], 'dist', { recursive: true })" ${JSON.stringify(join(ROOT, 'dist'))}`,
    );
    await symlink(join(ROOT, 'node_modules'), join(directory, 'node_modules'), 'dir');
    const packed = await run('npm', ['pack', '--dry-run'], { cwd: directory });
    assert.equal(packed.status, 0, packed.stderr);
    assert.match(packed.stderr, /total files: 48/);
  });
});
