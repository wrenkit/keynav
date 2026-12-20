import type { Locator, Page } from '@playwright/test';
import { getDocsUrl } from '../storybook';
import { LAYOUT_CONTROL_SUFFIX } from './constants';

/** The legend's tables, in the order they are shown, found by their role like a reader would. */
export function getLegendTables(scope: Page | Locator): Locator {
  return scope.getByRole('region', { name: 'Keys' }).getByRole('table');
}

/** The captions of the legend tables, in the order they are shown, first demo first. */
export async function readLegendTitles(scope: Page | Locator): Promise<string[]> {
  return getLegendTables(scope).locator('caption').allTextContents();
}

/**
 * Opens one docs page on its own and waits for its first demo to have rendered its legend. It waits
 * for a legend table, not any table: the docs text now has tables of its own, which can render
 * before the demo does.
 */
export async function openDocsPage(page: Page, id: string): Promise<void> {
  await page.goto(getDocsUrl(id));
  await getLegendTables(page.locator('#storybook-docs')).first().waitFor();
}

/** The select that sets the layout of the first demo on a docs page. */
export function getLayoutControl(page: Page): Locator {
  return page.locator(`#storybook-docs select[id$="${LAYOUT_CONTROL_SUFFIX}"]`);
}
