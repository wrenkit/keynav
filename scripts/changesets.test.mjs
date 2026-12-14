// Tests for the Changesets setup: the config, the changesets that are waiting, and what
// `changeset version` does to a private package. Run with `npm run check:release`.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { cp, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const CHANGESET_DIR = join(ROOT, '.changeset');
const CHANGESET_BIN = join(ROOT, 'node_modules', '@changesets', 'cli', 'bin.js');
const CONFIG_NAME = 'config.json';
const README_NAME = 'README.md';
const CHANGESET_FRONTMATTER = /^---\n([\s\S]*?)\n---\n/;
const BUMP_TYPES = ['patch', 'minor', 'major'];

/** The bump a fixture changeset asks for, and the version it must lead to from 0.0.0. */
const FIXTURE_BUMP = 'minor';
const FIXTURE_START_VERSION = '0.0.0';
const FIXTURE_EXPECTED_VERSION = '0.1.0';
const FIXTURE_SUMMARY = 'Fixture summary line for the changelog.';

async function readJson(path) {
  return JSON.parse(await readFile(path, 'utf8'));
}

/** The changeset files that are waiting for a release. The README and the config are not. */
async function listChangesets() {
  const names = await readdir(CHANGESET_DIR);
  return names.filter((name) => name.endsWith('.md') && name !== README_NAME);
}

/**
 * Builds a throwaway project that has this repository's real Changesets config, a private
 * package with this package's name, and one fixture changeset. Returns its directory.
 */
async function makeFixtureProject() {
  const { name } = await readJson(join(ROOT, 'package.json'));
  const directory = await mkdtemp(join(tmpdir(), 'keynav-changesets-'));
  await mkdir(join(directory, '.changeset'));
  await cp(
    join(CHANGESET_DIR, CONFIG_NAME),
    join(directory, '.changeset', CONFIG_NAME),
  );
  await writeFile(
    join(directory, 'package.json'),
    JSON.stringify({ name, version: FIXTURE_START_VERSION, private: true }, null, 2),
  );
  await writeFile(
    join(directory, '.changeset', 'fixture-change.md'),
    `---\n'${name}': ${FIXTURE_BUMP}\n---\n\n${FIXTURE_SUMMARY}\n`,
  );
  return { directory, name };
}

test('the config publishes publicly, versions the private package and never tags it', async () => {
  const config = await readJson(join(CHANGESET_DIR, CONFIG_NAME));
  assert.equal(config.access, 'public');
  assert.equal(config.baseBranch, 'main');
  assert.equal(config.commit, false);
  assert.deepEqual(config.privatePackages, { version: true, tag: false });
});

test('every changeset that is waiting names this package with a valid bump', async () => {
  const { name } = await readJson(join(ROOT, 'package.json'));
  for (const file of await listChangesets()) {
    const text = await readFile(join(CHANGESET_DIR, file), 'utf8');
    const frontmatter = text.match(CHANGESET_FRONTMATTER);
    assert.ok(frontmatter, `${file} has no frontmatter`);
    const lines = frontmatter[1].split('\n');
    assert.equal(lines.length, 1, `${file} should name exactly one package`);
    const [, packageName, bump] = lines[0].match(/^'?([^':]+)'?:\s*(\w+)$/) ?? [];
    assert.equal(packageName, name, `${file} names the wrong package`);
    assert.ok(BUMP_TYPES.includes(bump), `${file} has the bump "${bump}"`);
    assert.ok(
      text.slice(frontmatter[0].length).trim().length > 0,
      `${file} has no summary`,
    );
  }
});

test('changeset version bumps a private package and writes the changelog', async () => {
  const { directory, name } = await makeFixtureProject();
  try {
    await execFileAsync(process.execPath, [CHANGESET_BIN, 'version'], {
      cwd: directory,
    });
    const manifest = await readJson(join(directory, 'package.json'));
    assert.equal(manifest.version, FIXTURE_EXPECTED_VERSION);
    assert.equal(manifest.private, true, 'versioning must not flip the private flag');
    const changelog = await readFile(join(directory, 'CHANGELOG.md'), 'utf8');
    assert.match(changelog, new RegExp(`^# ${name}`));
    assert.match(changelog, new RegExp(`## ${FIXTURE_EXPECTED_VERSION}`));
    assert.match(changelog, new RegExp(FIXTURE_SUMMARY));
    const remaining = (await readdir(join(directory, '.changeset'))).filter((file) =>
      file.endsWith('.md'),
    );
    assert.deepEqual(remaining, [], 'the changeset is consumed by the version step');
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('a private package has nothing to publish, so the release plan is empty', async () => {
  const { directory } = await makeFixtureProject();
  try {
    const planPath = join(directory, 'plan.json');
    await execFileAsync(
      process.execPath,
      [CHANGESET_BIN, 'publish-plan', '-o', planPath],
      {
        cwd: directory,
      },
    );
    const plan = await readJson(planPath);
    assert.deepEqual(plan.plan, []);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
