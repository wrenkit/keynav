import type { Locator, Page } from '@playwright/test';
import { getDocsUrl } from '../storybook';
import { DOCS_STORY_ELEMENT_PREFIX, PLAYGROUND_STORY_ID } from './constants';

/** The legend cards, in the order they are shown, found by their role like a reader would. */
export function getLegends(scope: Page | Locator): Locator {
  return scope.locator('.key-legend');
}

/** The group sections of the legend cards, in the order they are shown. */
export function getLegendGroups(scope: Page | Locator): Locator {
  return getLegends(scope).locator('.key-legend__group');
}

/** The rows of every legend group, in the order they are shown. */
export function getLegendRows(scope: Page | Locator): Locator {
  return getLegends(scope).locator('.key-legend__row');
}

/** The titles of the legend groups, in the order they are shown, first demo first. */
export async function readLegendTitles(scope: Page | Locator): Promise<string[]> {
  return getLegendGroups(scope).locator('.key-legend__title').allTextContents();
}

/**
 * Opens one docs page on its own and waits for its first demo to have rendered its legend. It waits
 * for a legend group, not a page table: the docs text now has tables of its own, which can render
 * before the demo does.
 */
export async function openDocsPage(page: Page, id: string): Promise<void> {
  await page.goto(getDocsUrl(id));
  // Another demo's legend can mount before the first demo's, so wait for the legend of the first
  // demo, the Playground, inside its own story element on the docs page.
  await getLegendGroups(
    page.locator(`#${DOCS_STORY_ELEMENT_PREFIX}${PLAYGROUND_STORY_ID}`),
  )
    .first()
    .waitFor();
}

/** The inline radio group that sets the layout of the first demo on a docs page. */
export function getLayoutControl(page: Page): Locator {
  return page.locator('#storybook-docs').getByRole('group', { name: 'layout' }).first();
}

/** Picks a layout in the docs page's inline radio control. */
export async function chooseLayout(page: Page, layout: string): Promise<void> {
  await getLayoutControl(page)
    .getByRole('radio', { name: layout, exact: true })
    .check();
}
