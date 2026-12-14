// Tests for smoke-deployment.mjs against a small local server that stands in for a deployment.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createServer } from 'node:http';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import {
  BYPASS_HEADER,
  DOCS_ENTRY_ID,
  DOCS_PAGE_PATH,
  INDEX_PATH,
  smokeDeployment,
} from './smoke-deployment.mjs';

const execFileAsync = promisify(execFile);
const SCRIPT = fileURLToPath(new URL('./smoke-deployment.mjs', import.meta.url));

/** A secret-looking value. It only has to be recognizable in the output. */
const FAKE_SECRET = 'not-a-real-secret-0123456789';

/** The story index of a healthy deployment: it lists the docs page the check looks for. */
const HEALTHY_INDEX = JSON.stringify({
  entries: { [DOCS_ENTRY_ID]: { id: DOCS_ENTRY_ID } },
});

/**
 * Starts a server whose routes are given as `{ [path]: { status, body } }`. A path that is not
 * listed answers 404. Returns the base URL, the headers each request carried, and a stop function.
 */
async function startServer(routes) {
  const requests = [];
  const server = createServer((request, response) => {
    requests.push({ url: request.url, headers: request.headers });
    const route = routes[request.url];
    response.statusCode = route ? route.status : 404;
    response.end(route ? route.body : 'not found');
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    requests,
    stop: () => new Promise((resolve) => server.close(resolve)),
  };
}

const HEALTHY = {
  '/': { status: 200, body: '<html></html>' },
  [DOCS_PAGE_PATH]: { status: 200, body: '<html></html>' },
  [INDEX_PATH]: { status: 200, body: HEALTHY_INDEX },
};

test('a healthy deployment has no failures', async () => {
  const server = await startServer(HEALTHY);
  try {
    assert.deepEqual(await smokeDeployment(server.baseUrl), []);
  } finally {
    await server.stop();
  }
});

test('a base URL with a trailing slash works the same', async () => {
  const server = await startServer(HEALTHY);
  try {
    assert.deepEqual(await smokeDeployment(`${server.baseUrl}/`), []);
  } finally {
    await server.stop();
  }
});

test('the index page answering 500 is reported', async () => {
  const server = await startServer({ ...HEALTHY, '/': { status: 500, body: '' } });
  try {
    const failures = await smokeDeployment(server.baseUrl);
    assert.equal(failures.length, 1);
    assert.equal(failures[0], '/: answered 500');
  } finally {
    await server.stop();
  }
});

test('a missing docs page is reported', async () => {
  const { [DOCS_PAGE_PATH]: _missing, ...routes } = HEALTHY;
  const server = await startServer(routes);
  try {
    const failures = await smokeDeployment(server.baseUrl);
    assert.equal(failures.length, 1);
    assert.ok(failures[0].includes(DOCS_PAGE_PATH));
    assert.match(failures[0], /404/);
  } finally {
    await server.stop();
  }
});

test('a story index that does not list the docs page is reported', async () => {
  const server = await startServer({
    ...HEALTHY,
    [INDEX_PATH]: { status: 200, body: JSON.stringify({ entries: {} }) },
  });
  try {
    const failures = await smokeDeployment(server.baseUrl);
    assert.equal(failures.length, 1);
    assert.ok(failures[0].includes(DOCS_ENTRY_ID));
  } finally {
    await server.stop();
  }
});

test('a story index that is not JSON is reported, not thrown', async () => {
  const server = await startServer({
    ...HEALTHY,
    [INDEX_PATH]: { status: 200, body: '<html>sign in</html>' },
  });
  try {
    const failures = await smokeDeployment(server.baseUrl);
    assert.equal(failures.length, 1);
    assert.ok(failures[0].includes(INDEX_PATH));
  } finally {
    await server.stop();
  }
});

test('an unreachable deployment is reported for every page', async () => {
  const server = await startServer(HEALTHY);
  const { baseUrl } = server;
  await server.stop();
  const failures = await smokeDeployment(baseUrl);
  assert.equal(failures.length, 3);
});

test('the protection bypass header is sent only when a secret is given', async () => {
  const server = await startServer(HEALTHY);
  try {
    await smokeDeployment(server.baseUrl);
    assert.ok(server.requests.every(({ headers }) => !(BYPASS_HEADER in headers)));
    server.requests.length = 0;
    await smokeDeployment(server.baseUrl, { bypassSecret: FAKE_SECRET });
    assert.equal(server.requests.length, 3);
    assert.ok(
      server.requests.every(({ headers }) => headers[BYPASS_HEADER] === FAKE_SECRET),
    );
  } finally {
    await server.stop();
  }
});

test('the command exits 0 on a healthy deployment and prints no secret', async () => {
  const server = await startServer(HEALTHY);
  try {
    const { stdout, stderr } = await execFileAsync(
      process.execPath,
      [SCRIPT, server.baseUrl],
      {
        env: { ...process.env, VERCEL_AUTOMATION_BYPASS_SECRET: FAKE_SECRET },
      },
    );
    assert.ok(!`${stdout}${stderr}`.includes(FAKE_SECRET));
  } finally {
    await server.stop();
  }
});

test('the command exits 1 and prints each failure, but no secret', async () => {
  const server = await startServer({ ...HEALTHY, '/': { status: 500, body: '' } });
  try {
    await assert.rejects(
      execFileAsync(process.execPath, [SCRIPT, server.baseUrl], {
        env: { ...process.env, VERCEL_AUTOMATION_BYPASS_SECRET: FAKE_SECRET },
      }),
      (error) => {
        assert.equal(error.code, 1);
        assert.match(error.stderr, /500/);
        assert.ok(!`${error.stdout}${error.stderr}`.includes(FAKE_SECRET));
        return true;
      },
    );
  } finally {
    await server.stop();
  }
});

test('the command exits 2 with a usage line when no URL is given', async () => {
  await assert.rejects(execFileAsync(process.execPath, [SCRIPT]), (error) => {
    assert.equal(error.code, 2);
    assert.match(error.stderr, /usage/i);
    return true;
  });
});
