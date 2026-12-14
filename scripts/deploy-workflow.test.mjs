// Static checks of the Storybook deploy setup: .github/workflows/storybook-deploy.yml and
// vercel.json. GitHub Actions only runs a workflow that is on the default branch, so these
// checks read the files instead of running them. They guard the things that must never drift:
// secrets are only referenced, previews never deploy to production, and the production job waits
// for an environment.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const WORKFLOW_PATH = '.github/workflows/storybook-deploy.yml';
const VERCEL_JSON_PATH = 'vercel.json';

const workflowText = readFileSync(`${ROOT}${WORKFLOW_PATH}`, 'utf8');
const workflow = parse(workflowText);
const vercelText = readFileSync(`${ROOT}${VERCEL_JSON_PATH}`, 'utf8');
const vercel = JSON.parse(vercelText);
const packageJson = JSON.parse(readFileSync(`${ROOT}package.json`, 'utf8'));

const { verify, preview, production } = workflow.jobs;

/** Every secret the workflow may read. The bypass secret is optional, the other three are not. */
const ALLOWED_SECRETS = [
  'VERCEL_TOKEN',
  'VERCEL_ORG_ID',
  'VERCEL_PROJECT_ID',
  'VERCEL_AUTOMATION_BYPASS_SECRET',
];

/** The text of every `run` step of a job, joined. */
function runText(job) {
  return job.steps.map((step) => step.run ?? '').join('\n');
}

/** The step of a job with this name, or undefined. */
function findStep(job, name) {
  return job.steps.find((step) => step.name === name);
}

test('the workflow has the three jobs: verify, preview and production', () => {
  assert.deepEqual(Object.keys(workflow.jobs), ['verify', 'preview', 'production']);
});

test('the workflow runs on pull requests and on pushes to main only', () => {
  assert.deepEqual(Object.keys(workflow.on).sort(), ['pull_request', 'push']);
  assert.deepEqual(workflow.on.push.branches, ['main']);
});

test('the workflow can only read the repository', () => {
  assert.deepEqual(workflow.permissions, { contents: 'read' });
  for (const job of Object.values(workflow.jobs))
    assert.equal(job.permissions, undefined);
});

test('the verify job runs ci:verify', () => {
  assert.ok(runText(verify).includes('npm run ci:verify'));
});

test('both deploy jobs wait for verify', () => {
  assert.equal(preview.needs, 'verify');
  assert.equal(production.needs, 'verify');
});

test('every action is pinned to a commit', () => {
  const uses = Object.values(workflow.jobs).flatMap((job) =>
    job.steps.map((step) => step.uses).filter(Boolean),
  );
  assert.ok(uses.length > 0);
  for (const use of uses) assert.match(use, /@[0-9a-f]{40}$/, use);
});

test('the Vercel CLI is pinned to an exact version', () => {
  assert.match(workflow.env.VERCEL_CLI_VERSION, /^\d+\.\d+\.\d+$/);
  for (const job of [preview, production]) {
    assert.match(
      runText(job),
      /npm install --global vercel@"?\$\{?VERCEL_CLI_VERSION\}?"?/,
    );
  }
});

test('secrets are only referenced by name, never written out', () => {
  const referenced = [...workflowText.matchAll(/secrets\.([A-Z0-9_]+)/g)].map(
    ([, name]) => name,
  );
  assert.ok(referenced.length > 0);
  for (const name of referenced) assert.ok(ALLOWED_SECRETS.includes(name), name);
  assert.ok(
    !/(prj_|team_)[A-Za-z0-9]+/.test(workflowText),
    'a Vercel ID is written out',
  );
  assert.ok(
    !/[A-Za-z0-9]{24,}/.test(workflowText.replace(/[0-9a-f]{40}/g, '')),
    'a long token-like value is written out',
  );
});

test('the three required secrets are the ones the deploy steps read', () => {
  for (const job of [preview, production]) {
    const env = JSON.stringify(job.steps.map((step) => step.env ?? {}));
    for (const name of ['VERCEL_TOKEN', 'VERCEL_ORG_ID', 'VERCEL_PROJECT_ID']) {
      assert.ok(env.includes(`secrets.${name}`), `${name} in the ${job.name} job`);
    }
  }
});

test('no run step echoes a secret or puts one in a command line', () => {
  for (const job of [preview, production]) {
    const script = runText(job);
    assert.ok(!script.includes('secrets.'), 'a secret is interpolated into a script');
    assert.ok(!/echo[^\n]*\$\{?VERCEL_(TOKEN|ORG_ID|PROJECT_ID)/.test(script));
    assert.ok(!/echo[^\n]*BYPASS/.test(script));
    assert.ok(!script.includes('set -x'));
  }
});

test('the preview job runs only for pull requests from this repository', () => {
  assert.ok(preview.if.includes("github.event_name == 'pull_request'"));
  assert.ok(
    preview.if.includes(
      'github.event.pull_request.head.repo.full_name == github.repository',
    ),
  );
});

test('the preview job never deploys to production', () => {
  const script = runText(preview);
  assert.ok(!script.includes('--prod'));
  assert.ok(!script.includes('environment=production'));
  assert.ok(script.includes('--environment=preview'));
  assert.equal(preview.environment, undefined);
});

test('the production job waits for an environment and is switched off by default', () => {
  assert.equal(typeof production.environment.name, 'string');
  assert.ok(production.environment.name.length > 0);
  assert.ok(production.if.includes("github.event_name == 'push'"));
  assert.ok(production.if.includes("github.ref == 'refs/heads/main'"));
  assert.ok(production.if.includes("vars.STORYBOOK_PRODUCTION_DEPLOY == 'enabled'"));
});

test('only the production job deploys with --prod', () => {
  const script = runText(production);
  assert.ok(script.includes('vercel build --prod'));
  assert.ok(script.includes('--prebuilt --prod'));
  assert.ok(script.includes('--environment=production'));
});

test('each deploy job pulls, builds, then deploys the prebuilt output', () => {
  for (const job of [preview, production]) {
    const script = runText(job);
    const order = ['vercel pull', 'vercel build', 'vercel deploy --prebuilt'].map(
      (part) => script.indexOf(part),
    );
    assert.ok(order.every((index) => index >= 0));
    assert.deepEqual(
      [...order].sort((a, b) => a - b),
      order,
    );
  }
});

test('each deploy job writes the URL to the job summary before the smoke check', () => {
  for (const job of [preview, production]) {
    const names = job.steps.map((step) => step.name);
    const summary = job.steps.findIndex((step) =>
      (step.run ?? '').includes('GITHUB_STEP_SUMMARY'),
    );
    const smoke = job.steps.findIndex((step) =>
      (step.run ?? '').includes('scripts/smoke-deployment.mjs'),
    );
    assert.ok(summary >= 0, `a summary step in ${names}`);
    assert.ok(smoke > summary, 'the smoke check runs after the summary');
  }
});

test('the smoke check gets the deployment URL and the optional bypass secret', () => {
  for (const job of [preview, production]) {
    const step = job.steps.find((s) =>
      (s.run ?? '').includes('scripts/smoke-deployment.mjs'),
    );
    assert.ok(step.env.DEPLOYMENT_URL.includes('steps.'));
    assert.equal(
      step.env.VERCEL_AUTOMATION_BYPASS_SECRET,
      '${{ secrets.VERCEL_AUTOMATION_BYPASS_SECRET }}',
    );
  }
});

test('the deploy step refuses a result that is not an https URL', () => {
  for (const job of [preview, production]) {
    assert.match(runText(job), /https:\/\/\*/);
  }
});

test('deployments of one ref do not overlap', () => {
  assert.ok(workflow.concurrency.group.includes('github.ref'));
});

test('every job has a timeout', () => {
  for (const job of Object.values(workflow.jobs))
    assert.equal(typeof job['timeout-minutes'], 'number');
});

test('vercel.json builds the static Storybook and turns the Git integration off', () => {
  assert.equal(vercel.framework, null);
  assert.equal(vercel.outputDirectory, 'storybook-static');
  assert.equal(vercel.buildCommand, 'npm run build-storybook');
  assert.ok(packageJson.scripts['build-storybook']);
  assert.deepEqual(vercel.git, { deploymentEnabled: false });
});

test('vercel.json holds no token or ID', () => {
  assert.ok(!/(prj_|team_|orgId|projectId)/.test(vercelText));
});

test('the production job is not reachable from a pull request', () => {
  const { if: condition } = production;
  assert.ok(!condition.includes('pull_request'));
});

test('the verify gate is a step, not a dependency on Vercel', () => {
  assert.ok(findStep(verify, 'Run ci:verify') || runText(verify).includes('ci:verify'));
  assert.ok(!JSON.stringify(workflow).includes('deployment_status'));
});
