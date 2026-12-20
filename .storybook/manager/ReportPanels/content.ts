/** Every word the three report panels show. */
export const reportPanelContent = {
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
      'Counts from the last full run of every suite, recorded by the report script. A suite passes when none of its tests failed.',
    columns: ['Suite', 'Command', 'Passed', 'Failed', 'Skipped', 'Total', 'Status'],
    passed: 'Passed',
    failed: 'Failed',
    summary: (passed: number | string, total: number | string) =>
      `${passed} of ${total} tests passed across all suites`,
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
