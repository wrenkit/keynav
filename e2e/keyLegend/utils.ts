import type { Locator, Page } from '@playwright/test';
import { getDocsUrl } from '../storybook';
import {
  DOCS_STORY_ELEMENT_PREFIX,
  LAYOUT_CONTROL_SUFFIX,
  PLAYGROUND_STORY_ID,
} from './constants';

/** The legend's tables, in the order they are shown, found by their role like a reader would. */
export function getLegendTables(scope: Page | Locator): Locator {
  return scope.getByRole('region', { name: 'Keys' }).getByRole('table');
}

/** The captions of the legend tables, in the order they are shown, first demo first. */
export async function readLegendTitles(scope: Page | Locator): Promise<string[]> {
  return getLegendTables(scope).locator('caption').allTextContents();
}

/** Opens one docs page on its own and waits for its first demo to have rendered its legend. */
export async function openDocsPage(page: Page, id: string): Promise<void> {
  await page.goto(getDocsUrl(id));
  // The first table on the page can be the Controls table, and another demo's legend can mount
  // before the first demo's, so wait for the legend of the first demo, the Playground, itself.
  await getLegendTables(
    page.locator(`#${DOCS_STORY_ELEMENT_PREFIX}${PLAYGROUND_STORY_ID}`),
  )
    .first()
    .waitFor();
}

/** The select that sets the layout of the first demo on a docs page. */
export function getLayoutControl(page: Page): Locator {
  return page.locator(`#storybook-docs select[id$="${LAYOUT_CONTROL_SUFFIX}"]`);
}
