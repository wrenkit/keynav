import {
  A11Y_REPORT_TYPE,
  AXE_DID_NOT_RUN_MESSAGE,
  BLOCKING_IMPACTS,
  LOG_INDENT,
  NODES_WORD,
  NODE_WORD,
} from './constants';
import type { AxeResult, AxeViolation, StoryReport, ViolationSplit } from './types';

/** Whether a violation fails the run: its impact is serious or critical. */
export function isBlocking({ impact }: AxeViolation): boolean {
  return impact != null && BLOCKING_IMPACTS.includes(impact);
}

/** Splits violations into the ones that fail the run and the ones that are only logged. */
export function splitViolations(violations: AxeViolation[]): ViolationSplit {
  return {
    blocking: violations.filter(isBlocking),
    reported: violations.filter((violation) => !isBlocking(violation)),
  };
}

function formatViolation({ id, impact, help, helpUrl, nodes }: AxeViolation): string {
  const count = `${nodes.length} ${nodes.length === 1 ? NODE_WORD : NODES_WORD}`;
  return [
    `[${impact ?? 'unrated'}] ${id}: ${help} (${count})`,
    ...nodes.map(({ target }) => `${LOG_INDENT}${String(target)}`),
    `${LOG_INDENT}${helpUrl}`,
  ].join('\n');
}

/** One block of text per violation, under a line that names the story. */
export function formatViolations(storyId: string, violations: AxeViolation[]): string {
  return [storyId, ...violations.map(formatViolation)].join('\n');
}

function isAxeResult(result: unknown): result is AxeResult {
  return (
    typeof result === 'object' &&
    result !== null &&
    Array.isArray((result as AxeResult).violations)
  );
}

/**
 * The axe result the Storybook a11y addon put in the story's reports. Throws when there is none,
 * or when the report carries an error, so a check that did not run is never read as a pass.
 */
export function findAxeResult(reports: StoryReport[]): AxeResult {
  const report = reports.find(({ type }) => type === A11Y_REPORT_TYPE);
  const error = (report?.result as { error?: unknown } | undefined)?.error;
  if (error) throw error instanceof Error ? error : new Error(String(error));
  if (!report || !isAxeResult(report.result)) throw new Error(AXE_DID_NOT_RUN_MESSAGE);
  return report.result;
}

/**
 * Checks the reports of one finished story. Moderate, minor and unrated violations are passed to
 * `log` as one block; any serious or critical violation throws an error that names the story and
 * lists only those violations. Throws too when axe did not run (see {@link findAxeResult}).
 */
export function checkAxeReports(
  storyId: string,
  reports: StoryReport[],
  log: (message: string) => void,
): void {
  const { blocking, reported } = splitViolations(findAxeResult(reports).violations);
  if (reported.length > 0) log(formatViolations(storyId, reported));
  if (blocking.length > 0) throw new Error(formatViolations(storyId, blocking));
}
