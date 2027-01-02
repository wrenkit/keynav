// Static checks of .github/workflows/release.yml. GitHub Actions only runs a workflow that is on
// the default branch, so these checks read the file instead of running it. They guard what must
// never drift: nothing publishes while package.json is private, the publish job waits for an
// environment, only that job can ask for an OIDC token, and no npm token is ever referenced.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const WORKFLOW_PATH = '.github/workflows/release.yml';

const workflowText = readFileSync(`${ROOT}${WORKFLOW_PATH}`, 'utf8');
const workflow = parse(workflowText);
const jobs = workflow.jobs;
const jobEntries = Object.entries(jobs);

const PUBLISH_ENVIRONMENT = 'npm-release';
const GATE_SCRIPT = 'scripts/release-gate.mjs';
const CHANGESETS_ACTION = 'changesets/action/';
const COMMIT_SUBJECT = /^[a-z]+\([a-z-]+\): .+/;
const PINNED_USE = /^[\w.-]+\/[\w./-]+@[0-9a-f]{40}$/;

/** The step of a job whose `uses` starts with this prefix, or undefined. */
function findUse(job, prefix) {
  return job.steps.find((step) => step.uses?.startsWith(prefix));
}

/** The step of a job whose `run` contains this text, or undefined. */
function findRun(job, text) {
  return job.steps.find((step) => step.run?.includes(text));
}

/** The text of every `run` step of a job, joined. */
function runText(job) {
  return job.steps.map((step) => step.run ?? '').join('\n');
}

test('the workflow has the five jobs, in this order', () => {
  assert.deepEqual(Object.keys(jobs), [
    'dry-run',
    'select-mode',
    'version',
    'pack',
    'publish',
  ]);
});

test('the workflow runs on pull requests and on pushes to main, and cannot be started by hand', () => {
  assert.deepEqual(Object.keys(workflow.on).sort(), ['pull_request', 'push']);
  assert.deepEqual(workflow.on.push.branches, ['main']);
  assert.equal(workflow.on.push.tags, undefined);
});

test('the workflow starts with no permissions and every job asks for its own', () => {
  assert.deepEqual(workflow.permissions, {});
  for (const [name, job] of jobEntries) {
    assert.ok(job.permissions, `${name} must declare its permissions`);
  }
});

test('only the version job can write to the repository or pull requests', () => {
  for (const [name, job] of jobEntries) {
    const writes = Object.entries(job.permissions)
      .filter(([, level]) => level === 'write')
      .map(([scope]) => scope)
      .sort();
    const expected =
      name === 'version'
        ? ['contents', 'pull-requests']
        : name === 'publish'
          ? ['id-token']
          : [];
    assert.deepEqual(writes, expected, `${name} has the wrong write permissions`);
  }
});

test('only the publish job can ask for an OIDC token', () => {
  for (const [name, job] of jobEntries) {
    assert.equal(
      job.permissions['id-token'] === 'write',
      name === 'publish',
      `${name} has the wrong id-token permission`,
    );
  }
});

test('the dry-run job only runs on pull requests, never publishes and has no environment', () => {
  const dryRun = jobs['dry-run'];
  assert.equal(dryRun.if, "github.event_name == 'pull_request'");
  assert.equal(dryRun.environment, undefined);
  assert.ok(findRun(dryRun, 'npm run build'));
  // `npm publish --dry-run` asks the registry, which refuses a version that is already
  // published. After a release, every pull request still has that version until the next
  // changeset bumps it, so the dry run packs the tarball instead.
  const packStep = findRun(dryRun, 'npm pack');
  assert.ok(packStep, 'the dry run packs the tarball');
  assert.match(packStep.run, /^npm pack --dry-run$/);
  assert.equal(
    findRun(dryRun, 'npm publish'),
    undefined,
    'the dry run does not publish',
  );
  assert.equal(findUse(dryRun, CHANGESETS_ACTION + 'publish'), undefined);
});

test('no run step publishes for real: npm publish only appears with --dry-run', () => {
  for (const [name, job] of jobEntries) {
    for (const line of runText(job).split('\n')) {
      if (line.includes('npm publish') || line.includes('changeset publish')) {
        assert.match(
          line,
          /npm publish --dry-run\b/,
          `${name} publishes for real: ${line}`,
        );
      }
    }
  }
});

test('everything except the dry run starts from select-mode, which only runs on pushes to main', () => {
  const condition = jobs['select-mode'].if;
  assert.match(condition, /github\.event_name == 'push'/);
  assert.match(condition, /github\.ref == 'refs\/heads\/main'/);
  for (const name of ['version', 'pack', 'publish']) {
    assert.ok(
      [jobs[name].needs].flat().includes('select-mode'),
      `${name} must need select-mode`,
    );
  }
});

test('the select-mode job reports the mode, the publish plan and whether the package is public', () => {
  const selectMode = jobs['select-mode'];
  const gate = findRun(selectMode, GATE_SCRIPT);
  assert.ok(gate, 'the job runs the release gate');
  assert.equal(gate.id, 'gate');
  assert.equal(
    findUse(selectMode, CHANGESETS_ACTION + 'select-mode').id,
    'select-mode',
  );
  assert.deepEqual(Object.keys(selectMode.outputs).sort(), [
    'mode',
    'publish-plan-artifact-id',
    'publishable',
  ]);
  assert.equal(selectMode.outputs.publishable, '${{ steps.gate.outputs.publishable }}');
});

test('the version job needs the mode "version" and gives the pull request a conventional title', () => {
  const version = jobs.version;
  assert.match(version.if, /needs\.select-mode\.outputs\.mode == 'version'/);
  const step = findUse(version, CHANGESETS_ACTION + 'version');
  assert.match(step.with['commit-message'], COMMIT_SUBJECT);
  assert.match(step.with['pr-title'], COMMIT_SUBJECT);
});

test('the pack and publish jobs need the mode "publish" and a package that is not private', () => {
  for (const name of ['pack', 'publish']) {
    const condition = jobs[name].if;
    assert.match(condition, /needs\.select-mode\.outputs\.mode == 'publish'/, name);
    assert.match(condition, /needs\.select-mode\.outputs\.publishable == 'true'/, name);
  }
  assert.deepEqual([jobs.publish.needs].flat().sort(), ['pack', 'select-mode']);
});

test('the publish job waits for the npm-release environment', () => {
  assert.equal(jobs.publish.environment, PUBLISH_ENVIRONMENT);
});

test('the publish job refuses a private package and an old npm before it publishes', () => {
  const steps = jobs.publish.steps;
  const publishIndex = steps.findIndex((step) =>
    step.uses?.startsWith(CHANGESETS_ACTION + 'publish'),
  );
  const publicIndex = steps.findIndex((step) =>
    step.run?.includes(`${GATE_SCRIPT} --require-public`),
  );
  const npmIndex = steps.findIndex((step) =>
    step.run?.includes(`${GATE_SCRIPT} --require-npm`),
  );
  assert.ok(publishIndex > -1, 'the job publishes');
  assert.ok(
    publicIndex > -1 && publicIndex < publishIndex,
    'the private check comes first',
  );
  assert.ok(npmIndex > -1 && npmIndex < publishIndex, 'the npm check comes first');
});

test('the publish job refuses a version reserved for local publishing before it publishes', () => {
  const steps = jobs.publish.steps;
  const publishIndex = steps.findIndex((step) =>
    step.uses?.startsWith(CHANGESETS_ACTION + 'publish'),
  );
  const ciPublishIndex = steps.findIndex(
    (step) => step.run?.trim() === `node ${GATE_SCRIPT} --require-ci-publish`,
  );
  assert.ok(publishIndex > -1, 'the job publishes');
  assert.ok(
    ciPublishIndex > -1 && ciPublishIndex < publishIndex,
    'the local-publish check runs before publishing',
  );
});

test('the pack and publish jobs still skip when the release gate reports not publishable', () => {
  for (const name of ['pack', 'publish']) {
    assert.match(
      jobs[name].if,
      /needs\.select-mode\.outputs\.publishable == 'true'/,
      name,
    );
  }
});
test('the pack job checks the tarball that Changesets packed before it uploads it', () => {
  const steps = jobs.pack.steps;
  const packIndex = steps.findIndex((step) =>
    step.uses?.startsWith(CHANGESETS_ACTION + 'pack'),
  );
  const checkIndex = steps.findIndex(
    (step) =>
      step.run?.trim() ===
      'node scripts/check-packed-package.mjs --changeset-pack-dir "$RUNNER_TEMP"',
  );
  assert.ok(packIndex > -1, 'the pack job packs with Changesets');
  assert.ok(
    checkIndex > packIndex,
    'the packed tarball is checked after the pack step',
  );
});

test('the dry run packs through the prepack check', () => {
  const manifest = JSON.parse(readFileSync(`${ROOT}package.json`, 'utf8'));
  assert.equal(
    manifest.scripts.prepack,
    'node scripts/check-packed-package.mjs --build',
  );
  assert.match(
    manifest.scripts['check:release'],
    /scripts\/check-packed-package\.test\.mjs/,
  );
});

test('publishing uses provenance, and creates no tags and no GitHub releases', () => {
  const step = findUse(jobs.publish, CHANGESETS_ACTION + 'publish');
  assert.equal(step.env.NPM_CONFIG_PROVENANCE, 'true');
  assert.equal(step.with['create-github-releases'], false);
  assert.equal(step.with['push-git-tags'], false);
  assert.equal(
    step.with['pack-dir-artifact-id'],
    '${{ needs.pack.outputs.pack-dir-artifact-id }}',
  );
});

test('no npm token and no secret of any kind is referenced', () => {
  assert.doesNotMatch(workflowText, /NPM_TOKEN|NODE_AUTH_TOKEN|_authToken/);
  assert.doesNotMatch(workflowText, /\bsecrets\./);
});

test('every action is pinned to a full commit SHA', () => {
  for (const [name, job] of jobEntries) {
    for (const step of job.steps) {
      if (step.uses) {
        assert.match(step.uses, PINNED_USE, `${name}: ${step.uses}`);
      }
    }
  }
});

test('checkout never keeps git credentials, and no job caches npm', () => {
  for (const [name, job] of jobEntries) {
    for (const step of job.steps) {
      if (step.uses?.startsWith('actions/checkout@')) {
        assert.equal(step.with['persist-credentials'], false, name);
      }
      if (step.uses?.startsWith('actions/setup-node@')) {
        assert.equal(step.with['package-manager-cache'], false, name);
        assert.equal(step.with.cache, undefined, name);
      }
    }
  }
});

test('the version job checks out the full git history', () => {
  // `changeset version` looks up the commit that added each changeset to link it in the
  // changelog. In a shallow clone it deepens the clone with `git fetch`, which fails because
  // checkout keeps no credentials, so the job needs the whole history from the start.
  const checkout = findUse(jobs.version, 'actions/checkout@');
  assert.ok(checkout, 'the version job checks out the repository');
  assert.equal(checkout.with['fetch-depth'], 0);
});

test('a push to main never cancels a release run that is in progress', () => {
  assert.equal(
    workflow.concurrency['cancel-in-progress'],
    "${{ github.event_name == 'pull_request' }}",
  );
});

test('every job has a timeout', () => {
  for (const [name, job] of jobEntries) {
    assert.ok(job['timeout-minutes'] > 0, `${name} needs timeout-minutes`);
  }
});
