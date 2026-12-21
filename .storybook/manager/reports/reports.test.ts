import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const REPORTS_DIR = import.meta.dirname;

/** Repository folders whose paths must not be published in the Storybook reports. */
const INTERNAL_PATH_PATTERN = /(^|[^A-Za-z0-9_@-])(src|e2e|scripts|\.storybook|dist)\//;

interface PublishedCase {
  s: string;
  t: string;
  k: string[];
}

const tests = JSON.parse(readFileSync(join(REPORTS_DIR, 'tests.json'), 'utf8')) as {
  cases: PublishedCase[];
};

describe('published Storybook reports', () => {
  it('store no repository file path in any report file', () => {
    for (const file of readdirSync(REPORTS_DIR).filter((name) =>
      name.endsWith('.json'),
    )) {
      const text = readFileSync(join(REPORTS_DIR, file), 'utf8');
      expect(text.match(INTERNAL_PATH_PATTERN), file).toBeNull();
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
