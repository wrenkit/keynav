// Checks for the release workflow (.github/workflows/release.yml).
//
//   node scripts/release-gate.mjs                  Says whether package.json may be published and
//                                                  writes publishable=true|false to GITHUB_OUTPUT.
//                                                  Always exits 0, so a private package skips.
//   node scripts/release-gate.mjs --require-public Exits 1 while package.json has "private": true.
//   node scripts/release-gate.mjs --require-npm    Exits 1 if npm is too old for trusted publishing.
//   node scripts/release-gate.mjs --require-ci-publish
//                                                  Exits 1 while package.json is private, and for
//                                                  @wrenkit/keynav 0.1.2 or 0.1.3, which are
//                                                  published locally.
//
// @wrenkit/keynav 0.1.2 and 0.1.3 are published locally by the owner, so the normal check reports
// them as not publishable and CI skips packing and publishing them. Later versions are publishable
// again.
//
// `--manifest <path>` reads another package.json (the tests use it).
import { execFile } from 'node:child_process';
import { appendFile, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

/** The first npm release that can publish with trusted publishing (npm's documentation). */
export const MIN_NPM_VERSION = '11.5.1';

const DEFAULT_MANIFEST = new URL('../package.json', import.meta.url);
const OUTPUT_NAME = 'publishable';

const PUBLIC_REASON = 'package.json is not private, so the package may be published.';

/** The releases that the owner publishes locally, so CI must not publish them. */
const LOCAL_PUBLISH_PACKAGE = '@wrenkit/keynav';
const LOCAL_PUBLISH_VERSIONS = ['0.1.2', '0.1.3'];

function localPublishReason(version) {
  return (
    `${LOCAL_PUBLISH_PACKAGE}@${version} is reserved for local publishing, so CI ` +
    'does not publish it. Publish it locally, as CONTRIBUTING.md describes.'
  );
}

/** The reason for a package that is not publishable, naming the value that makes it private. */
function privateReason(value) {
  return (
    `package.json has "private": ${JSON.stringify(value)}, so nothing is published. Remove ` +
    'the flag or set it to false in the pull request that makes the package public.'
  );
}

/**
 * Whether package.json is private. It fails closed: only an absent flag or the boolean false is
 * public. npm treats any other value, such as the string "false", as private.
 */
function privateGate(manifest) {
  const flag = manifest.private;
  if (flag === undefined || flag === false) {
    return { publishable: true, reason: PUBLIC_REASON };
  }
  return { publishable: false, reason: privateReason(flag) };
}

/** Whether a package.json is one of the releases reserved for local publishing. */
function isReservedForLocalPublishing(manifest) {
  return (
    manifest.name === LOCAL_PUBLISH_PACKAGE &&
    LOCAL_PUBLISH_VERSIONS.includes(manifest.version)
  );
}

/**
 * Whether CI may publish a package.json. The private-package check comes first. Then
 * @wrenkit/keynav 0.1.2 and 0.1.3 are not publishable, because they are reserved for local
 * publishing.
 */
export function releaseGate(manifest) {
  const privacy = privateGate(manifest);
  if (!privacy.publishable) {
    return privacy;
  }
  if (isReservedForLocalPublishing(manifest)) {
    return { publishable: false, reason: localPublishReason(manifest.version) };
  }
  return privacy;
}

/** Compares dotted version numbers: -1, 0 or 1. */
export function compareVersions(left, right) {
  const leftParts = left.split('.').map(Number);
  const rightParts = right.split('.').map(Number);
  for (
    let index = 0;
    index < Math.max(leftParts.length, rightParts.length);
    index += 1
  ) {
    const difference = (leftParts[index] ?? 0) - (rightParts[index] ?? 0);
    if (difference !== 0) {
      return Math.sign(difference);
    }
  }
  return 0;
}

export function npmSupportsTrustedPublishing(version) {
  return compareVersions(version, MIN_NPM_VERSION) >= 0;
}

async function readManifest(path) {
  return JSON.parse(await readFile(path, 'utf8'));
}

async function run(args) {
  const known = new Set([
    '--require-public',
    '--require-npm',
    '--require-ci-publish',
    '--manifest',
  ]);
  const unknown = args.find((argument, index) => {
    const isValueOfManifest = args[index - 1] === '--manifest';
    return argument.startsWith('--') ? !known.has(argument) : !isValueOfManifest;
  });
  if (unknown !== undefined) {
    console.error(`Unknown argument: ${unknown}`);
    return 2;
  }
  const manifestIndex = args.indexOf('--manifest');
  const manifestPath =
    manifestIndex === -1 ? DEFAULT_MANIFEST : args[manifestIndex + 1];

  if (args.includes('--require-npm')) {
    const { stdout } = await execFileAsync('npm', ['--version']);
    const version = stdout.trim();
    if (!npmSupportsTrustedPublishing(version)) {
      console.error(
        `npm ${version} cannot publish with trusted publishing. It needs ${MIN_NPM_VERSION} or later.`,
      );
      return 1;
    }
    console.log(`npm ${version} can publish with trusted publishing.`);
    return 0;
  }

  const manifest = await readManifest(manifestPath);
  if (args.includes('--require-ci-publish')) {
    const { publishable, reason } = releaseGate(manifest);
    if (!publishable) {
      console.error(reason);
      return 1;
    }
    console.log(reason);
    return 0;
  }

  if (args.includes('--require-public')) {
    const { publishable, reason } = privateGate(manifest);
    if (!publishable) {
      console.error(reason);
      return 1;
    }
    console.log(reason);
    return 0;
  }

  const { publishable, reason } = releaseGate(manifest);
  console.log(reason);
  if (process.env.GITHUB_OUTPUT) {
    await appendFile(process.env.GITHUB_OUTPUT, `${OUTPUT_NAME}=${publishable}\n`);
  }
  return 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  run(process.argv.slice(2)).then(
    (status) => {
      process.exitCode = status;
    },
    (error) => {
      console.error(error.message);
      process.exitCode = 2;
    },
  );
}
