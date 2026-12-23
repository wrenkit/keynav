import { expect } from '@playwright/test';
import type { FrameLocator, Locator, Page } from '@playwright/test';
import {
  DOCS_HEADING,
  LINK_CONTAINERS,
  MANAGER_PATH_PREFIX,
  PREVIEW_IFRAME,
  SIDEBAR,
  STORY_HEADING,
} from './constants';
import type { DocsNavLink } from './types';

/** The manager address of a docs page or a story. */
export function getManagerUrl(id: string, docs: boolean): string {
  return `${MANAGER_PATH_PREFIX}${docs ? '/docs/' : '/story/'}${id}`;
}

/** Opens a docs page in the Storybook manager and waits for its title. */
export async function openDocsInManager(page: Page, id: string): Promise<void> {
  await page.goto(getManagerUrl(id, true));
  await getPreview(page).locator(DOCS_HEADING).waitFor();
}

/** The preview frame of the manager. */
export function getPreview(page: Page): FrameLocator {
  return page.frameLocator(PREVIEW_IFRAME);
}

/** The internal link on the open docs page, found by its kind and its name. */
export function getDocsLink(page: Page, { kind, name }: DocsNavLink): Locator {
  return getPreview(page)
    .locator(LINK_CONTAINERS[kind])
    .getByRole('link', { name, exact: true })
    .first();
}

/** Whether the link leads to a docs page rather than to a story. */
export function leadsToDocs({ to }: DocsNavLink): boolean {
  return to.endsWith('--docs');
}

/**
 * Checks that the manager shows the target page: the address names it, its title is drawn in
 * the preview, the sidebar is still visible, and the preview holds no second manager.
 */
export async function expectManagerShows(page: Page, link: DocsNavLink): Promise<void> {
  const preview = getPreview(page);
  const heading = preview.locator(leadsToDocs(link) ? DOCS_HEADING : STORY_HEADING);
  await expect(heading).toHaveText(link.heading);
  await expect(page).toHaveURL(
    (url) => url.search === getManagerUrl(link.to, leadsToDocs(link)).slice(1),
  );
  expect(new URL(page.url()).pathname).toBe('/');
  await expect(page.locator(SIDEBAR)).toBeVisible();
  await expect(page.locator(PREVIEW_IFRAME)).toHaveCount(1);
  await expect(preview.locator(PREVIEW_IFRAME)).toHaveCount(0);
}
