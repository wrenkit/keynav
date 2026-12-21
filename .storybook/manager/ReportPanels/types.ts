/** One export path in `sizes.json`. */
export interface SizePath {
  exportPath: string;
  name: string;
  /** Minified and gzipped bytes. */
  size: number;
  /** The size-limit budget, in bytes. */
  limit: number;
  passed: boolean;
}

/** The data of the Path Sizes panel, written by `npm run reports:storybook`. */
export interface SizesReport {
  generatedAt: string;
  command: string;
  measure: string;
  runtimeDependencies: number;
  paths: SizePath[];
}

/** One test suite in `tests.json`. */
export interface TestSuite {
  name: string;
  command: string;
  runner: string;
  total: number;
  passed: number;
  failed: number;
  skipped: number;
  files?: number;
  projects?: Record<string, number>;
}

/** The data of the Test Results panel, written by `npm run reports:storybook`. */
export interface TestsReport {
  generatedAt: string;
  command: string;
  environment: ReportEnvironment;
  suites: TestSuite[];
  /** Every individual test case of every suite. */
  cases: TestCase[];
}

/** Where a report was produced. */
export interface ReportEnvironment {
  node: string;
  platform: string;
  cpu: string;
}

/** One operation in `performance.json`. */
export interface BenchmarkResult {
  id: string;
  name: string;
  detail: string;
  items: number;
  medianNsPerOp: number;
  minNsPerOp: number;
  opsPerSecond: number;
}

/** The data of the Performance panel, written by `npm run bench`. */
export interface PerformanceReport {
  generatedAt: string;
  command: string;
  environment: ReportEnvironment;
  method: string;
  results: BenchmarkResult[];
}

/** Props every report panel gets from the addon registration. */
export interface ReportPanelProps {
  /** Whether the panel is the selected one. A hidden panel renders nothing. */
  active: boolean;
}

/** One test case in `tests.json`, with compact keys written by the report script. */
export interface TestCase {
  /** The ids of the report scopes this case covers. Its repository file path is not published. */
  k: string[];
  /** Suite, the chain of describe titles. */
  s: string;
  /** Test title. */
  t: string;
  /** `passed`, `failed` or `skipped`. */
  st: string;
  /** Duration in milliseconds, as the runner measured it. */
  d: number;
  /** Runner: `vitest`, `axe`, `node --test` or `playwright <project>`. */
  r: string;
}
