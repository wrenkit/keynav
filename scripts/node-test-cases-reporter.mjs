import { relative } from 'node:path';

/**
 * A `node --test` reporter that writes one JSON line per test case, with compact keys matching
 * the Vitest and Playwright cases in `tests.json`: `f` file, `s` suite, `t` title, `st` status,
 * `d` duration in ms, `r` runner. Suites are flattened into their tests.
 */
export default async function* nodeTestCasesReporter(source) {
  for await (const event of source) {
    if (event.type !== 'test:pass' && event.type !== 'test:fail') continue;
    const { data } = event;
    if (data.details?.type === 'suite') continue;
    const status =
      event.type === 'test:pass'
        ? data.skip || data.todo
          ? 'skipped'
          : 'passed'
        : 'failed';
    const file = data.file ? relative(process.cwd(), data.file) : '';
    yield `${JSON.stringify({
      f: file,
      s: data.nesting > 0 ? '' : '',
      t: data.name,
      st: status,
      d: Math.round((data.details?.duration_ms ?? 0) * 100) / 100,
      r: 'node --test',
    })}\n`;
  }
}
