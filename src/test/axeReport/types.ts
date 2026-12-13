/** How serious axe-core rates a violation. */
export type AxeImpact = 'minor' | 'moderate' | 'serious' | 'critical';

/** One page element a violation was found on. */
export interface AxeNode {
  /** Selector path to the element, as axe reports it. */
  target: unknown;
}

/** The part of an axe-core violation these checks read. */
export interface AxeViolation {
  id: string;
  impact?: AxeImpact | null;
  help: string;
  helpUrl: string;
  nodes: AxeNode[];
}

/** The part of an axe-core run result these checks read. */
export interface AxeResult {
  violations: AxeViolation[];
}

/** A story report as the Storybook a11y addon adds it, which carries the axe result. */
export interface StoryReport {
  type: string;
  result: unknown;
}

/** Violations split by whether they fail the run. */
export interface ViolationSplit {
  /** Serious and critical: these fail the story. */
  blocking: AxeViolation[];
  /** Moderate, minor and unrated: these are only written to the log. */
  reported: AxeViolation[];
}
