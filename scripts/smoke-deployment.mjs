// Smoke check of a deployed Storybook: the index page and one docs page answer 200, and the
// story index lists that docs page.
//
// Usage: node scripts/smoke-deployment.mjs <deployment URL>
// When the deployment is behind Vercel Deployment Protection, set
// VERCEL_AUTOMATION_BYPASS_SECRET and it is sent as the protection bypass header. The secret is
// never printed.
import { fileURLToPath } from 'node:url';

export const INDEX_PAGE_PATH = '/';
export const INDEX_PATH = '/index.json';

/** The docs entry the check looks for: the first page of the guide (`.storybook/docs`). */
export const DOCS_ENTRY_ID = 'docs-introduction--docs';

/** The address that renders that docs page on its own. */
export const DOCS_PAGE_PATH = `/iframe.html?viewMode=docs&id=${DOCS_ENTRY_ID}`;

/** The header Vercel reads the Deployment Protection bypass secret from. */
export const BYPASS_HEADER = 'x-vercel-protection-bypass';

const BYPASS_ENV = 'VERCEL_AUTOMATION_BYPASS_SECRET';
const OK = 200;
const EXIT_FAILED = 1;
const EXIT_USAGE = 2;
const USAGE = 'Usage: node scripts/smoke-deployment.mjs <deployment URL>';

/** Fetches one path. Returns the status and body, or the reason the request did not complete. */
async function get(baseUrl, path, headers) {
  try {
    const response = await fetch(`${baseUrl}${path}`, { headers, redirect: 'follow' });
    return { status: response.status, body: await response.text() };
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error) };
  }
}

/** One line for a path that did not answer 200. */
function describeFailure(path, { status, error }) {
  return error
    ? `${path}: the request failed (${error})`
    : `${path}: answered ${status}`;
}

/** Whether the story index is JSON that lists the docs entry. */
function listsDocsEntry(body) {
  try {
    return DOCS_ENTRY_ID in (JSON.parse(body).entries ?? {});
  } catch {
    return false;
  }
}

/**
 * Checks a deployment and returns one line per failure; an empty list means it passed.
 *
 * @param baseUrl The deployment address, with or without a trailing slash.
 * @param options.bypassSecret The Deployment Protection bypass secret, when the project has one.
 */
export async function smokeDeployment(baseUrl, { bypassSecret } = {}) {
  const root = baseUrl.replace(/\/+$/, '');
  const headers = bypassSecret ? { [BYPASS_HEADER]: bypassSecret } : {};
  const failures = [];
  for (const path of [INDEX_PAGE_PATH, DOCS_PAGE_PATH, INDEX_PATH]) {
    const result = await get(root, path, headers);
    if (result.status !== OK) {
      failures.push(describeFailure(path, result));
    } else if (path === INDEX_PATH && !listsDocsEntry(result.body)) {
      failures.push(`${path}: does not list the docs entry "${DOCS_ENTRY_ID}"`);
    }
  }
  return failures;
}

async function main() {
  const [baseUrl] = process.argv.slice(2);
  if (!baseUrl) {
    console.error(USAGE);
    return EXIT_USAGE;
  }
  const failures = await smokeDeployment(baseUrl, {
    bypassSecret: process.env[BYPASS_ENV],
  });
  failures.forEach((failure) => console.error(failure));
  if (failures.length === 0) console.log(`smoke check passed: ${baseUrl}`);
  return failures.length === 0 ? 0 : EXIT_FAILED;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exitCode = await main();
