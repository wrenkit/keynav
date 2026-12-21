/** Every word the three report panels show. */
export const reportPanelContent = {
  scope: {
    wholePackage: 'Whole package',
    scopedTo: (label: string) => `Scoped to ${label}`,
    showAllPaths: 'Show all package paths',
    showAllBenchmarks: 'Show all benchmarks',
    showAllTests: 'Show all test cases',
  },
  generated: 'Measured',
  refresh: 'Refresh with',
  pathSizes: {
    title: 'Bundle size per export path',
    intro:
      'Minified and gzipped size of each entry point against its size-limit budget. The budgets live in .size-limit.ts.',
    zeroDependencies: '0 runtime dependencies',
    columns: ['Export path', 'Gzipped', 'Budget', 'Used', 'Headroom'],
    withinBudget: 'Within budget',
    overBudget: 'Over budget',
    usageLabel: (path: string) => `Budget used by ${path}`,
  },
  testResults: {
    title: 'Test results',
    intro:
      'Every test case of the last full run, recorded by the report script, with the time each one took. A suite passes when none of its tests failed.',
    columns: ['Suite', 'Command', 'Passed', 'Failed', 'Skipped', 'Total', 'Status'],
    passed: 'Passed',
    failed: 'Failed',
    summary: (passed: number | string, total: number | string) =>
      `${passed} of ${total} tests passed across all suites`,
    scopedIntro:
      'Every test case that covers this playground: its unit and integration tests, its end to end tests in each browser, and its axe check, with the time each one took.',
    scopedSummary: (
      passed: number | string,
      total: number | string,
      duration: string,
    ) => `${passed} / ${total} passed · ${duration} total`,
    caseColumns: ['Status', 'Test case', 'Suite', 'File', 'Runner', 'Duration'],
    statusLabels: {
      passed: 'Pass',
      failed: 'Fail',
      skipped: 'Skip',
    } as Record<string, string>,
    noCases: 'No recorded test case covers this playground.',
    environment: 'Run on',
  },
  performance: {
    title: 'Runtime performance',
    intro:
      'Time per call of the core operations on a collection of 1,000 items, measured in Node with jsdom. The bars use a log scale.',
    columns: [
      'Operation',
      'Median per call',
      'Fastest per call',
      'Calls per second',
      'Relative (log scale)',
    ],
    relativeLabel: (name: string) => `${name}, time relative to the slowest operation`,
    environment: 'Measured on',
  },
};
