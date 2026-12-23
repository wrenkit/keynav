import { expect, test } from '@playwright/test';
import {
  COLLAPSED_COMPONENT_IDS,
  MANAGER_PATH_PREFIX,
  SIDEBAR,
  SIDEBAR_ORDER,
  START_STORY_ID,
  TALL_VIEWPORT,
} from './constants';

test.describe('sidebar order', () => {
  test.use({ viewport: TALL_VIEWPORT });

  test('lists the guide pages in reading order, then React, then Core', async ({
    page,
  }) => {
    await page.goto(`${MANAGER_PATH_PREFIX}${START_STORY_ID}`);
    await expect(page.locator(SIDEBAR)).toBeVisible();
    for (const id of COLLAPSED_COMPONENT_IDS) {
      const row = page.locator(`${SIDEBAR} [data-item-id="${id}"]`).first();
      await row.scrollIntoViewIfNeeded();
      if ((await row.getAttribute('aria-expanded')) !== 'true') {
        await row.locator('button').first().click();
      }
      await expect(row).toHaveAttribute('aria-expanded', 'true');
    }
    const ids = await page.$$eval(`${SIDEBAR} [data-item-id]`, (elements) =>
      elements.map((element) => element.getAttribute('data-item-id')),
    );
    expect(ids).toEqual(SIDEBAR_ORDER);
  });
});
