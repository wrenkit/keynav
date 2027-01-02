// Tests for release-gate.mjs: the checks that keep the release workflow from publishing while
// the package is private, and from publishing with an npm that cannot do trusted publishing.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import {
  MIN_NPM_VERSION,
  compareVersions,
  npmSupportsTrustedPublishing,
  releaseGate,
} from './release-gate.mjs';

const execFileAsync = promisify(execFile);
const SCRIPT = fileURLToPath(new URL('./release-gate.mjs', import.meta.url));

/** Runs the script with the given arguments and environment. Never throws on a non-zero exit. */
async function runScript(args, env = {}) {
  try {
    const { stdout } = await execFileAsync(process.execPath, [SCRIPT, ...args], {
      env: { ...process.env, GITHUB_OUTPUT: '', ...env },
    });
    return { status: 0, stdout };
  } catch (error) {
    return { status: error.code, stdout: error.stdout, stderr: error.stderr };
  }
}

/** Writes a package.json with the given fields into a temp directory and returns its path. */
async function makeManifest(fields) {
  const directory = await mkdtemp(join(tmpdir(), 'keynav-gate-'));
  const path = join(directory, 'package.json');
  await writeFile(
    path,
    JSON.stringify({ name: '@wrenkit/keynav', version: '0.1.0', ...fields }),
  );
  return { directory, path };
}

test('a package marked private is not publishable, and the reason says so', () => {
  const result = releaseGate({ name: 'a', version: '1.0.0', private: true });
  assert.equal(result.publishable, false);
  assert.match(result.reason, /"private": true/);
});

test('a package without the private flag, or with it set to false, is publishable', () => {
  assert.equal(releaseGate({ name: 'a', version: '1.0.0' }).publishable, true);
  assert.equal(
    releaseGate({ name: 'a', version: '1.0.0', private: false }).publishable,
    true,
  );
});

test('only an absent flag or the boolean false is publishable, anything else counts as private', () => {
  for (const value of ['true', 'false', 1, 0, null, {}, []]) {
    const result = releaseGate({ name: 'a', version: '1.0.0', private: value });
    assert.equal(result.publishable, false, `private: ${JSON.stringify(value)}`);
  }
});

test('compareVersions orders dotted numbers numerically', () => {
  assert.equal(compareVersions('11.5.1', '11.5.1'), 0);
  assert.equal(compareVersions('11.10.0', '11.9.9'), 1);
  assert.equal(compareVersions('10.9.9', '11.0.0'), -1);
});

test('npm supports trusted publishing from 11.5.1 on', () => {
  assert.equal(MIN_NPM_VERSION, '11.5.1');
  assert.equal(npmSupportsTrustedPublishing('11.5.1'), true);
  assert.equal(npmSupportsTrustedPublishing('11.21.1'), true);
  assert.equal(npmSupportsTrustedPublishing('12.0.0'), true);
  assert.equal(npmSupportsTrustedPublishing('11.5.0'), false);
  assert.equal(npmSupportsTrustedPublishing('10.9.2'), false);
});

test('the script reports a private package and exits 0, so the publish is skipped', async () => {
  const { directory, path } = await makeManifest({ private: true });
  const outputPath = join(directory, 'output.txt');
  try {
    const result = await runScript(['--manifest', path], { GITHUB_OUTPUT: outputPath });
    assert.equal(result.status, 0);
    assert.match(result.stdout, /"private": true/);
    assert.equal(await readFile(outputPath, 'utf8'), 'publishable=false\n');
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('the script reports a public package as publishable', async () => {
  const { directory, path } = await makeManifest({});
  const outputPath = join(directory, 'output.txt');
  try {
    const result = await runScript(['--manifest', path], { GITHUB_OUTPUT: outputPath });
    assert.equal(result.status, 0);
    assert.equal(await readFile(outputPath, 'utf8'), 'publishable=true\n');
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('--require-public refuses a private package and accepts a public one', async () => {
  const privateProject = await makeManifest({ private: true });
  const publicProject = await makeManifest({});
  try {
    const refused = await runScript([
      '--require-public',
      '--manifest',
      privateProject.path,
    ]);
    assert.equal(refused.status, 1);
    assert.match(refused.stderr, /"private": true/);
    const accepted = await runScript([
      '--require-public',
      '--manifest',
      publicProject.path,
    ]);
    assert.equal(accepted.status, 0);
  } finally {
    await rm(privateProject.directory, { recursive: true, force: true });
    await rm(publicProject.directory, { recursive: true, force: true });
  }
});

test('--require-npm accepts the npm of this machine only if it is new enough', async () => {
  const { stdout } = await execFileAsync('npm', ['--version']);
  const result = await runScript(['--require-npm']);
  assert.equal(result.status, npmSupportsTrustedPublishing(stdout.trim()) ? 0 : 1);
});

test('the script exits 2 for an unknown option', async () => {
  const result = await runScript(['--nope']);
  assert.equal(result.status, 2);
  assert.match(result.stderr, /--nope/);
});

// P34 and P35: @wrenkit/keynav 0.1.2 and 0.1.3 are published locally by the owner, so CI must
// not publish them.
const LOCAL_ONLY_VERSIONS = ['0.1.2', '0.1.3'];

for (const version of LOCAL_ONLY_VERSIONS) {
  const localOnly = { name: '@wrenkit/keynav', version };

  test(`releaseGate reserves @wrenkit/keynav ${version} for local publishing`, () => {
    const result = releaseGate(localOnly);
    assert.equal(result.publishable, false);
    assert.ok(result.reason.includes(version), result.reason);
    assert.match(result.reason, /local publishing/);
  });

  test(`releaseGate keeps the private-package check ahead of the ${version} exception`, () => {
    const result = releaseGate({ ...localOnly, private: true });
    assert.equal(result.publishable, false);
    assert.match(result.reason, /"private": true/);
    assert.doesNotMatch(result.reason, /local publishing/);
  });
}

test('releaseGate lets later @wrenkit/keynav versions and other packages publish', () => {
  for (const manifest of [
    { name: '@wrenkit/keynav', version: '0.1.1' },
    { name: '@wrenkit/keynav', version: '0.1.4' },
    { name: '@wrenkit/keynav', version: '0.2.0' },
    { name: '@wrenkit/keynav', version: '0.1.2-beta.0' },
    { name: '@wrenkit/keynav', version: '0.1.3-beta.0' },
    { name: 'other-package', version: '0.1.2' },
    { name: 'other-package', version: '0.1.3' },
  ]) {
    assert.equal(releaseGate(manifest).publishable, true, JSON.stringify(manifest));
  }
});

for (const version of LOCAL_ONLY_VERSIONS) {
  test(`the script reports ${version} as not publishable and exits 0, so pack and publish are skipped`, async () => {
    const { directory, path } = await makeManifest({ version });
    const outputPath = join(directory, 'output.txt');
    try {
      const result = await runScript(['--manifest', path], {
        GITHUB_OUTPUT: outputPath,
      });
      assert.equal(result.status, 0);
      assert.match(result.stdout, /reserved for local publishing/);
      assert.equal(await readFile(outputPath, 'utf8'), 'publishable=false\n');
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });
}

test('the script reports later versions as publishable', async () => {
  for (const version of ['0.1.4', '0.2.0']) {
    const { directory, path } = await makeManifest({ version });
    const outputPath = join(directory, 'output.txt');
    try {
      const result = await runScript(['--manifest', path], {
        GITHUB_OUTPUT: outputPath,
      });
      assert.equal(result.status, 0, version);
      assert.equal(await readFile(outputPath, 'utf8'), 'publishable=true\n', version);
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  }
});

test('--require-ci-publish refuses 0.1.2, 0.1.3 and private packages, and accepts other public versions', async () => {
  const cases = [
    {
      fields: { version: '0.1.2' },
      status: 1,
      message: /reserved for local publishing/,
    },
    {
      fields: { version: '0.1.3' },
      status: 1,
      message: /reserved for local publishing/,
    },
    { fields: { private: true }, status: 1, message: /"private": true/ },
    {
      fields: { version: '0.1.2', private: true },
      status: 1,
      message: /"private": true/,
    },
    {
      fields: { version: '0.1.3', private: true },
      status: 1,
      message: /"private": true/,
    },
    { fields: { version: '0.1.1' }, status: 0 },
    { fields: { version: '0.1.4' }, status: 0 },
    { fields: { version: '0.2.0' }, status: 0 },
  ];
  for (const { fields, status, message } of cases) {
    const { directory, path } = await makeManifest(fields);
    try {
      const result = await runScript(['--require-ci-publish', '--manifest', path]);
      const label = JSON.stringify(fields);
      assert.equal(result.status, status, label);
      if (message) {
        assert.match(result.stderr, message, label);
      }
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  }
});

test('--require-public is unchanged: it accepts the public 0.1.2 that CI leaves to the local publish', async () => {
  const { directory, path } = await makeManifest({ version: '0.1.2' });
  try {
    const result = await runScript(['--require-public', '--manifest', path]);
    assert.equal(result.status, 0);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
