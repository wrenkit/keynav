// Tests for lint-workflows.mjs. The pure helpers run offline. The last two tests run the real,
// pinned actionlint binary (downloaded once into node_modules/.cache) on small workflows.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { promisify } from 'node:util';
import {
  archiveUrl,
  ensureActionlint,
  lintWorkflows,
  platformKey,
  verifyChecksum,
} from './lint-workflows.mjs';

const execFileAsync = promisify(execFile);

const CONFIG = JSON.parse(
  await readFile(new URL('./actionlint.config.json', import.meta.url), 'utf8'),
);

const SUPPORTED = [
  ['linux', 'x64', 'linux_amd64'],
  ['linux', 'arm64', 'linux_arm64'],
  ['darwin', 'x64', 'darwin_amd64'],
  ['darwin', 'arm64', 'darwin_arm64'],
];

const GOOD_WORKFLOW = `name: good
on: push
permissions:
  contents: read
jobs:
  one:
    runs-on: ubuntu-latest
    steps:
      - run: echo hello
`;

const BAD_WORKFLOW = `name: bad
on: push
jobs:
  one:
    runs-on: ubuntu-latest
    steps:
      - run: echo \${{ github.not_a_real_context_property }}
        shell: not-a-shell
        unknown-key: 1
`;

/** Writes a git project (actionlint looks for one) with one workflow and returns its directory. */
async function makeProject(workflow) {
  const directory = await mkdtemp(join(tmpdir(), 'keynav-actionlint-'));
  await execFileAsync('git', ['init', '--quiet'], { cwd: directory });
  await mkdir(join(directory, '.github', 'workflows'), { recursive: true });
  await writeFile(join(directory, '.github', 'workflows', 'test.yml'), workflow);
  return directory;
}

test('platformKey maps each supported machine to a release name', () => {
  for (const [platform, arch, expected] of SUPPORTED) {
    assert.equal(platformKey(platform, arch), expected);
  }
});

test('platformKey names the machine when it is not supported', () => {
  assert.throws(() => platformKey('win32', 'x64'), /win32.*x64/);
});

test('the config pins a checksum for every supported machine', () => {
  for (const [, , key] of SUPPORTED) {
    assert.match(CONFIG.sha256[key], /^[0-9a-f]{64}$/, key);
  }
  assert.match(CONFIG.version, /^\d+\.\d+\.\d+$/);
});

test('archiveUrl points at the official release of the pinned version', () => {
  assert.equal(
    archiveUrl(CONFIG, 'linux_amd64'),
    `https://github.com/rhysd/actionlint/releases/download/v${CONFIG.version}/actionlint_${CONFIG.version}_linux_amd64.tar.gz`,
  );
});

test('verifyChecksum accepts the pinned bytes and rejects any other bytes', () => {
  const bytes = Buffer.from('some archive');
  const expected = createHash('sha256').update(bytes).digest('hex');
  assert.doesNotThrow(() => verifyChecksum(bytes, expected));
  assert.throws(() => verifyChecksum(Buffer.from('tampered'), expected), /checksum/i);
});

test('ensureActionlint refuses a download whose checksum does not match', async () => {
  const cacheDirectory = await mkdtemp(join(tmpdir(), 'keynav-actionlint-cache-'));
  let extracted = false;
  try {
    await assert.rejects(
      ensureActionlint({
        config: CONFIG,
        key: 'linux_amd64',
        cacheDirectory,
        download: async () => Buffer.from('not the real archive'),
        extract: async () => {
          extracted = true;
        },
      }),
      /checksum/i,
    );
    assert.equal(
      extracted,
      false,
      'a download that fails the check must not be unpacked',
    );
  } finally {
    await rm(cacheDirectory, { recursive: true, force: true });
  }
});

test('ensureActionlint downloads once and then reuses the cached binary', async () => {
  const cacheDirectory = await mkdtemp(join(tmpdir(), 'keynav-actionlint-cache-'));
  const bytes = Buffer.from('a pretend archive');
  const config = {
    ...CONFIG,
    sha256: { linux_amd64: createHash('sha256').update(bytes).digest('hex') },
  };
  let downloads = 0;
  const options = {
    config,
    key: 'linux_amd64',
    cacheDirectory,
    download: async () => {
      downloads += 1;
      return bytes;
    },
    extract: async (_archivePath, directory) => {
      await writeFile(join(directory, 'actionlint'), '#!/bin/sh\n');
    },
  };
  try {
    const first = await ensureActionlint(options);
    const second = await ensureActionlint(options);
    assert.equal(first, second);
    assert.equal(downloads, 1);
  } finally {
    await rm(cacheDirectory, { recursive: true, force: true });
  }
});

test('lintWorkflows passes a clean workflow', async () => {
  const directory = await makeProject(GOOD_WORKFLOW);
  try {
    const result = await lintWorkflows({ cwd: directory, quiet: true });
    assert.equal(result.status, 0, result.output);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('lintWorkflows fails a broken workflow and says what is wrong', async () => {
  const directory = await makeProject(BAD_WORKFLOW);
  try {
    const result = await lintWorkflows({ cwd: directory, quiet: true });
    assert.notEqual(result.status, 0);
    assert.match(result.output, /test\.yml/);
    assert.match(result.output, /unknown-key/);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
