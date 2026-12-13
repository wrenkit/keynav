import type { AxeImpact } from './types';

/** The impacts that fail a story. Moderate and minor violations are only logged. */
export const BLOCKING_IMPACTS: AxeImpact[] = ['serious', 'critical'];

/** The `type` of the report the Storybook a11y addon adds to a story. */
export const A11Y_REPORT_TYPE = 'a11y';

/** Shown when a story finished without an axe result, so a skipped check cannot pass. */
export const AXE_DID_NOT_RUN_MESSAGE =
  'axe did not run for this story: no a11y report with a violations list was found.';

/** Indents the lines under a violation in the log. */
export const LOG_INDENT = '  ';

export const NODE_WORD = 'node';
export const NODES_WORD = 'nodes';
