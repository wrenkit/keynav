import { expect, test } from '@playwright/test';
import { DOCS_HEADING, DOCS_NAV_LINKS, PREVIEW_IFRAME, SIDEBAR } from './constants';
import {
  expectManagerShows,
  getDocsLink,
  getManagerUrl,
  getPreview,
  leadsToDocs,
  openDocsInManager,
} from './utils';

test.describe('internal links of the documentation in the Storybook manager', () => {
  for (const link of DOCS_NAV_LINKS) {
    const title = `${link.kind} "${link.name}" on ${link.from} keeps the sidebar`;

    test(title, async ({ page }) => {
      await openDocsInManager(page, link.from);
      await expect(page.locator(SIDEBAR)).toBeVisible();

      await getDocsLink(page, link).click();

      await expectManagerShows(page, link);
    });

    test(`${title}, also from the keyboard`, async ({ page }) => {
      await openDocsInManager(page, link.from);

      await getDocsLink(page, link).focus();
      await page.keyboard.press('Enter');

      await expectManagerShows(page, link);
    });

    test(`${title}, and points a new tab at the manager`, async ({ page }) => {
      await openDocsInManager(page, link.from);

      const [tab] = await Promise.all([
        page.context().waitForEvent('page'),
        getDocsLink(page, link).click({ modifiers: ['ControlOrMeta'] }),
      ]);
      await tab.waitForLoadState();

      const url = new URL(tab.url());
      expect(url.pathname).toBe('/');
      expect(url.search).toBe(getManagerUrl(link.to, leadsToDocs(link)).slice(1));
      await expect(tab.locator(SIDEBAR)).toBeVisible();
      await expect(getPreview(tab).locator(PREVIEW_IFRAME)).toHaveCount(0);
      expect(new URL(page.url()).search).toBe(getManagerUrl(link.from, true).slice(1));
    });
  }

  test('the sidebar still navigates after an internal link was used', async ({
    page,
  }) => {
    const [first] = DOCS_NAV_LINKS;
    await openDocsInManager(page, first.from);
    await getDocsLink(page, first).click();
    await expectManagerShows(page, first);

    await page.locator(SIDEBAR).getByText('Keyboard', { exact: true }).first().click();

    await expect(getPreview(page).locator(DOCS_HEADING)).toHaveText('Keyboard');
    await expect(page.locator(SIDEBAR)).toBeVisible();
  });
});
