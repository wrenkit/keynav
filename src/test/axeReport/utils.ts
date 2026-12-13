import { BLOCKING_IMPACTS, LOG_INDENT, NODES_WORD, NODE_WORD } from './constants';
import type { AxeViolation, ViolationSplit } from './types';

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

/**
 * Checks the violations found in one story. Moderate, minor and unrated violations are passed to
 * `log` as one block; any serious or critical violation throws an error that names the story and
 * lists only those violations.
 */
export function checkAxeViolations(
  storyId: string,
  violations: AxeViolation[],
  log: (message: string) => void,
): void {
  const { blocking, reported } = splitViolations(violations);
  if (reported.length > 0) log(formatViolations(storyId, reported));
  if (blocking.length > 0) throw new Error(formatViolations(storyId, blocking));
}
