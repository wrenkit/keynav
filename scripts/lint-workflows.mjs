// Runs actionlint on the GitHub Actions workflows with a pinned release of the official binary.
// The binary is downloaded once from the actionlint GitHub release, checked against the SHA-256
// in actionlint.config.json, and cached under node_modules/.cache. Nothing is installed globally.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  access,
  chmod,
  mkdir,
  readFile,
  rename,
  rm,
  writeFile,
} from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CONFIG_URL = new URL('./actionlint.config.json', import.meta.url);
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const CACHE_PARENT = join(ROOT, 'node_modules', '.cache');
const BINARY_NAME = 'actionlint';
const ARCHIVE_NAME = 'actionlint.tar.gz';

const PLATFORM_NAMES = { linux: 'linux', darwin: 'darwin' };
const ARCH_NAMES = { x64: 'amd64', arm64: 'arm64' };

/** The release name of this machine, such as linux_amd64. Throws for a machine without one. */
export function platformKey(platform, arch) {
  const os = PLATFORM_NAMES[platform];
  const cpu = ARCH_NAMES[arch];
  if (!os || !cpu) {
    throw new Error(`actionlint is not set up for ${platform} on ${arch}.`);
  }
  return `${os}_${cpu}`;
}

/** The download address of the pinned release for one machine. */
export function archiveUrl(config, key) {
  return config.urlTemplate
    .replaceAll('{version}', config.version)
    .replaceAll('{platform}', key);
}

/** Throws unless the bytes hash to the expected SHA-256. */
export function verifyChecksum(bytes, expected) {
  const actual = createHash('sha256').update(bytes).digest('hex');
  if (actual !== expected) {
    throw new Error(
      `The actionlint download failed its checksum (expected ${expected}).`,
    );
  }
}

async function downloadBytes(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Downloading ${url} answered ${response.status}.`);
  }
  return Buffer.from(await response.arrayBuffer());
}

function runProcess(command, args, options) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, options);
    let output = '';
    child.stdout?.on('data', (chunk) => (output += chunk));
    child.stderr?.on('data', (chunk) => (output += chunk));
    child.on('error', reject);
    child.on('close', (status) => resolve({ status, output }));
  });
}

async function extractArchive(archivePath, directory) {
  const { status, output } = await runProcess('tar', [
    '-xzf',
    archivePath,
    '-C',
    directory,
    BINARY_NAME,
  ]);
  if (status !== 0) {
    throw new Error(`Unpacking the actionlint archive failed: ${output}`);
  }
}

async function exists(path) {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

/**
 * Returns the path of the pinned actionlint binary, downloading and unpacking it first if it is
 * not cached. The archive is checked before anything is unpacked, and the binary is moved into
 * place last, so an interrupted run never leaves a half-written binary behind.
 */
export async function ensureActionlint({
  config,
  key,
  cacheDirectory = join(CACHE_PARENT, `actionlint-${config.version}-${key}`),
  download = downloadBytes,
  extract = extractArchive,
}) {
  const binaryPath = join(cacheDirectory, BINARY_NAME);
  if (await exists(binaryPath)) {
    return binaryPath;
  }
  const expected = config.sha256[key];
  if (!expected) {
    throw new Error(`No actionlint checksum is pinned for ${key}.`);
  }
  const bytes = await download(archiveUrl(config, key));
  verifyChecksum(bytes, expected);
  const workDirectory = `${cacheDirectory}.partial`;
  await rm(workDirectory, { recursive: true, force: true });
  await mkdir(workDirectory, { recursive: true });
  try {
    const archivePath = join(workDirectory, ARCHIVE_NAME);
    await writeFile(archivePath, bytes);
    await extract(archivePath, workDirectory);
    await chmod(join(workDirectory, BINARY_NAME), 0o755);
    await rm(cacheDirectory, { recursive: true, force: true });
    await rename(workDirectory, cacheDirectory);
  } catch (error) {
    await rm(workDirectory, { recursive: true, force: true });
    throw error;
  }
  return binaryPath;
}

/** Runs actionlint in `cwd` on its workflows. Resolves with the exit status and the output. */
export async function lintWorkflows({ cwd = ROOT, quiet = false } = {}) {
  const config = JSON.parse(await readFile(CONFIG_URL, 'utf8'));
  const binary = await ensureActionlint({
    config,
    key: platformKey(process.platform, process.arch),
  });
  const result = await runProcess(binary, ['-no-color'], { cwd });
  if (!quiet && result.output) {
    process.stdout.write(result.output);
  }
  return result;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  lintWorkflows().then(
    ({ status }) => {
      process.exitCode = status;
    },
    (error) => {
      console.error(error.message);
      process.exitCode = 2;
    },
  );
}
