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

/** Violations split by whether they fail the run. */
export interface ViolationSplit {
  /** Serious and critical: these fail the story. */
  blocking: AxeViolation[];
  /** Moderate, minor and unrated: these are only written to the log. */
  reported: AxeViolation[];
}
