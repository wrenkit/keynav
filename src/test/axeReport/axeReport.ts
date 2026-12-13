import axe from 'axe-core';
import { AXE_DISABLED_RULES, AXE_EXCLUDED_SELECTORS } from './constants';
import type { AxeViolation } from './types';

/**
 * Runs axe-core on `root` (the whole page by default) and returns its violations. Page chrome
 * that is not the story is left out and the rules in {@link AXE_DISABLED_RULES} do not run.
 */
export async function runAxe(root: Element = document.body): Promise<AxeViolation[]> {
  const rules = Object.fromEntries(
    AXE_DISABLED_RULES.map((id) => [id, { enabled: false }]),
  );
  const { violations } = await axe.run(
    { include: [root], exclude: AXE_EXCLUDED_SELECTORS.map((selector) => [selector]) },
    { rules, resultTypes: ['violations'] },
  );
  return violations;
}
