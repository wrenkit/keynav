// Checks for the release workflow (.github/workflows/release.yml).
//
//   node scripts/release-gate.mjs                  Says whether package.json may be published and
//                                                  writes publishable=true|false to GITHUB_OUTPUT.
//                                                  Always exits 0, so a private package skips.
//   node scripts/release-gate.mjs --require-public Exits 1 while package.json has "private": true.
//   node scripts/release-gate.mjs --require-npm    Exits 1 if npm is too old for trusted publishing.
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

/** The reason for a package that is not publishable, naming the value that makes it private. */
function privateReason(value) {
  return (
    `package.json has "private": ${JSON.stringify(value)}, so nothing is published. Remove ` +
    'the flag or set it to false in the pull request that makes the package public.'
  );
}

/**
 * Whether a package.json may be published. It fails closed: only an absent flag or the boolean
 * false is publishable. npm treats any other value, such as the string "false", as private.
 */
export function releaseGate(manifest) {
  const flag = manifest.private;
  if (flag === undefined || flag === false) {
    return { publishable: true, reason: PUBLIC_REASON };
  }
  return { publishable: false, reason: privateReason(flag) };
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
  const known = new Set(['--require-public', '--require-npm', '--manifest']);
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

  const { publishable, reason } = releaseGate(await readManifest(manifestPath));
  if (args.includes('--require-public')) {
    if (!publishable) {
      console.error(reason);
      return 1;
    }
    console.log(reason);
    return 0;
  }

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
