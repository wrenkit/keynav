/**
 * Writes the data behind the Storybook Path Sizes and Test Results panels, from real runs:
 *
 * - `.storybook/manager/reports/sizes.json`: `npm run build`, then `size-limit --json`, every export path
 *   with its gzipped size and its budget.
 * - `.storybook/manager/reports/tests.json`: the Vitest unit and integration suite, the Node workflow and
 *   package tests, Playwright in Chromium, Firefox and WebKit, and the Storybook axe checks
 *   (`npm run test:a11y`).
 *
 * Run it with `npm run reports:storybook`, after `npm run build-storybook` for the Playwright
 * and axe runs. Every number comes from the run's own report; nothing is written by hand.
 */
import { spawnSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { cpus } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const REPORTS = resolve(ROOT, '.storybook/manager/reports');
const TMP = resolve(ROOT, 'node_modules/.cache/keynav-reports');

function run(command, args, env = {}) {
  const result = spawnSync(command, args, {
    cwd: ROOT,
    encoding: 'utf8',
    env: { ...process.env, ...env },
    maxBuffer: 256 * 1024 * 1024,
  });
  return {
    status: result.status ?? 1,
    stdout: result.stdout ?? '',
    stderr: result.stderr ?? '',
  };
}

async function readJson(path) {
  return JSON.parse(await readFile(path, 'utf8'));
}

async function writeReport(name, data) {
  await mkdir(REPORTS, { recursive: true });
  await writeFile(resolve(REPORTS, name), `${JSON.stringify(data, null, 2)}\n`);
}

function environment() {
  return {
    node: process.version,
    platform: `${process.platform} ${process.arch}`,
    cpu: cpus()[0]?.model ?? 'unknown',
  };
}

async function sizes() {
  const build = run('npm', ['run', 'build']);
  if (build.status !== 0) throw new Error(`npm run build failed:\n${build.stderr}`);
  const measured = run('npx', ['size-limit', '--json']);
  const entries = JSON.parse(measured.stdout);
  const pkg = await readJson(resolve(ROOT, 'package.json'));
  const paths = entries.map((entry) => {
    const match = /\((@wrenkit\/keynav(?:\/[\w-]+)?)\)/.exec(entry.name);
    return {
      exportPath: match ? match[1] : entry.name,
      name: entry.name,
      size: entry.size,
      limit: entry.sizeLimit,
      passed: entry.passed,
    };
  });
  await writeReport('sizes.json', {
    generatedAt: new Date().toISOString(),
    command: 'npm run size (size-limit --json)',
    measure:
      'minified + gzipped ESM, without the react and react-dom peer dependencies',
    runtimeDependencies: Object.keys(pkg.dependencies ?? {}).length,
    paths,
  });
  console.log(`sizes: ${paths.length} export paths`);
}

/** Reads `# tests N` style lines from the TAP summary of `node --test`. */
function readTapSummary(output) {
  const read = (label) => {
    const match = new RegExp(`^# ${label} (\\d+)$`, 'm').exec(output);
    return match ? Number(match[1]) : 0;
  };
  return {
    total: read('tests'),
    passed: read('pass'),
    failed: read('fail'),
    skipped: read('skipped'),
  };
}

function nodeTests(name, command, files) {
  const result = run('node', ['--test', '--test-reporter=tap', ...files]);
  return { name, command, runner: 'node --test', ...readTapSummary(result.stdout) };
}

async function vitestUnit() {
  const output = resolve(TMP, 'vitest.json');
  run('npx', ['vitest', 'run', '--reporter=json', `--outputFile=${output}`]);
  const report = await readJson(output);
  const projects = {};
  for (const file of report.testResults) {
    const project = file.name.includes('.server.test.') ? 'server' : 'dom';
    projects[project] = (projects[project] ?? 0) + file.assertionResults.length;
  }
  return {
    name: 'Unit and integration (Vitest)',
    command: 'npm test',
    runner: 'vitest',
    total: report.numTotalTests,
    passed: report.numPassedTests,
    failed: report.numFailedTests,
    skipped: report.numPendingTests + report.numTodoTests,
    files: report.testResults.length,
    projects,
  };
}

function playwrightProject(project) {
  const result = run('npx', [
    'playwright',
    'test',
    `--project=${project}`,
    '--reporter=json',
  ]);
  const report = JSON.parse(result.stdout);
  const { expected, unexpected, flaky, skipped } = report.stats;
  return {
    name: `End to end, ${project} (Playwright)`,
    command: `npm run test:e2e -- --project=${project}`,
    runner: 'playwright',
    total: expected + unexpected + flaky + skipped,
    passed: expected + flaky,
    failed: unexpected,
    skipped,
  };
}

async function storybookAxe() {
  const output = resolve(TMP, 'storybook.json');
  run('npx', [
    'vitest',
    'run',
    '--config',
    '.storybook/vitest.config.ts',
    '--reporter=json',
    `--outputFile=${output}`,
  ]);
  const report = await readJson(output);
  return {
    name: 'Story axe checks (Storybook + axe)',
    command: 'npm run test:a11y',
    runner: 'vitest browser, chromium',
    total: report.numTotalTests,
    passed: report.numPassedTests,
    failed: report.numFailedTests,
    skipped: report.numPendingTests + report.numTodoTests,
  };
}

async function tests() {
  await mkdir(TMP, { recursive: true });
  const suites = [
    await vitestUnit(),
    nodeTests('Package output (dist smoke)', 'npm run smoke:dist', [
      'scripts/dist-smoke.mjs',
    ]),
    nodeTests('Deployment workflow', 'npm run check:deploy', [
      'scripts/smoke-deployment.test.mjs',
      'scripts/deploy-workflow.test.mjs',
    ]),
    nodeTests('Release workflow and changesets', 'npm run check:release', [
      'scripts/changesets.test.mjs',
      'scripts/lint-workflows.test.mjs',
      'scripts/release-gate.test.mjs',
      'scripts/release-workflow.test.mjs',
    ]),
    playwrightProject('chromium'),
    playwrightProject('firefox'),
    playwrightProject('webkit'),
    await storybookAxe(),
  ];
  await writeReport('tests.json', {
    generatedAt: new Date().toISOString(),
    command: 'npm run reports:storybook',
    environment: environment(),
    suites,
  });
  for (const suite of suites) {
    console.log(`${suite.name.padEnd(40)} ${suite.passed}/${suite.total} passed`);
  }
}

const only = process.argv[2];
if (only !== 'tests') await sizes();
if (only !== 'sizes') await tests();
