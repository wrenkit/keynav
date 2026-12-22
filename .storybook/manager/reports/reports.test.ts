import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const REPORTS_DIR = import.meta.dirname;
const REPO_ROOT = resolve(REPORTS_DIR, '../../..');

/** Repository folders whose paths must not be published in the Storybook reports. */
const INTERNAL_PATH_PATTERN = /(^|[^A-Za-z0-9_@-])(src|e2e|scripts|\.storybook|dist)\//;

/**
 * Commands that run this repository's own tooling: package scripts, the test runners and the
 * install step of a checkout. Visitors install the package; they never run these.
 */
const INTERNAL_COMMAND_PATTERN =
  /\b(?:npm\s+(?:run|test|ci|t)\b|npx\s+\S|(?:pnpm|yarn|bun)\s+(?:run|exec|dlx|test)\b|(?:pnpm|yarn|bun)\s+(?:vitest|playwright|storybook|size-limit)\b)/g;

/** Consumer commands that install the published package, which public pages may show. */
const CONSUMER_INSTALL_PATTERN =
  /\b(?:npm\s+(?:install|i|add)|pnpm\s+(?:add|install|i)|yarn\s+add|bun\s+add)\s+@wrenkit\/keynav\b/g;

/** Folders whose files make up the public Storybook: its config, panels, docs, content and stories. */
const PUBLIC_SOURCE_DIRS = ['.storybook', 'src'];

/** File kinds that can carry text into the public Storybook. */
const PUBLIC_SOURCE_FILE = /\.(?:[cm]?[jt]sx?|mdx|json|html|css)$/;

interface PublishedCase {
  s: string;
  t: string;
  k: string[];
}

const tests = JSON.parse(readFileSync(join(REPORTS_DIR, 'tests.json'), 'utf8')) as {
  cases: PublishedCase[];
};

/** Every file under a folder, as paths relative to the repository root. */
function listFiles(dir: string): string[] {
  return readdirSync(join(REPO_ROOT, dir), { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return listFiles(path);
    return [path];
  });
}

/** The public Storybook source files, without the tests that check them. */
function publicSourceFiles(): string[] {
  return PUBLIC_SOURCE_DIRS.flatMap(listFiles).filter(
    (path) =>
      PUBLIC_SOURCE_FILE.test(path) &&
      !/\.test\.[cm]?[jt]sx?$/.test(path) &&
      (path.startsWith('.storybook/') || /\/story\//.test(path)),
  );
}

/** The internal commands a text contains, if any. */
function internalCommands(text: string): string[] {
  return [...text.matchAll(INTERNAL_COMMAND_PATTERN)].map(([match]) => match);
}

describe('published Storybook reports', () => {
  it('store no repository file path in any report file', () => {
    for (const file of readdirSync(REPORTS_DIR).filter((name) =>
      name.endsWith('.json'),
    )) {
      const text = readFileSync(join(REPORTS_DIR, file), 'utf8');
      expect(text.match(INTERNAL_PATH_PATTERN), file).toBeNull();
    }
  });

  it('store no internal project command in any report file', () => {
    for (const file of readdirSync(REPORTS_DIR).filter((name) =>
      name.endsWith('.json'),
    )) {
      const text = readFileSync(join(REPORTS_DIR, file), 'utf8');
      expect(internalCommands(text), file).toEqual([]);
    }
  });

  it('give every test case its scope keys instead of its file path', () => {
    expect(tests.cases.length).toBeGreaterThan(0);
    for (const testCase of tests.cases) {
      expect(Object.keys(testCase)).not.toContain('f');
      expect(Array.isArray(testCase.k)).toBe(true);
    }
  });

  it('scope test cases to the playgrounds that use them', () => {
    const covered = new Set(tests.cases.flatMap(({ k }) => k));
    expect(covered.has('coreFocusTrap')).toBe(true);
    expect(covered.has('keynavPlayground')).toBe(true);
  });
});

describe('public Storybook sources', () => {
  it('show no internal project command in panels, docs, content or stories', () => {
    const files = publicSourceFiles();
    expect(files.length).toBeGreaterThan(0);
    const offenders = files
      .map((path) => ({
        path: relative('.', path),
        commands: internalCommands(readFileSync(join(REPO_ROOT, path), 'utf8')),
      }))
      .filter(({ commands }) => commands.length > 0);
    expect(offenders).toEqual([]);
  });

  it('still recognise the consumer install commands as allowed', () => {
    const consumer = [
      'npm install @wrenkit/keynav',
      'pnpm add @wrenkit/keynav',
      'yarn add @wrenkit/keynav',
    ].join('\n');
    expect(internalCommands(consumer)).toEqual([]);
    expect(consumer.match(CONSUMER_INSTALL_PATTERN)).toHaveLength(3);
    expect(internalCommands('Refresh with npm run reports:storybook')).toEqual([
      'npm run',
    ]);
  });
});
