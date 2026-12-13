import type { AxeImpact } from './types';

/** The impacts that fail a story. Moderate and minor violations are only logged. */
export const BLOCKING_IMPACTS: AxeImpact[] = ['serious', 'critical'];

/**
 * Rules axe does not run. `region` asks that all page content sit inside a landmark; a story is
 * one component on a bare page, so the rule says nothing about the component. Axe's own docs
 * and the Storybook a11y addon turn it off for the same reason.
 */
export const AXE_DISABLED_RULES: string[] = ['region'];

/** Parts of the Storybook page that are not the story, so they are not checked. */
export const AXE_EXCLUDED_SELECTORS: string[] = [
  '.sb-wrapper',
  '#storybook-docs',
  '#storybook-highlights-root',
];

/** Indents the lines under a violation in the log. */
export const LOG_INDENT = '  ';

export const NODE_WORD = 'node';
export const NODES_WORD = 'nodes';
