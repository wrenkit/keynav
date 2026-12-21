import { expect, test } from '@playwright/test';
import { readDocsIds, readStoryIds } from '../storybook';
import {
  INTERNAL_PATH_PATTERN,
  MANAGER_PATH_PREFIX,
  PANEL_STORY_IDS,
  TEST_RESULTS_TAB,
} from './constants';

test.describe('public Storybook pages show no internal repository file paths', () => {
  test('no docs page shows a repository file path', async ({ page, request }) => {
    const ids = await readDocsIds(request);
    expect(ids.length).toBeGreaterThan(0);
    for (const id of ids) {
      await test.step(id, async () => {
        await page.goto('/iframe.html?id=' + id + '&viewMode=docs');
        const docs = page.locator('.sbdocs').first();
        await docs.waitFor();
        const text = await docs.innerText();
        expect(text.match(INTERNAL_PATH_PATTERN), id).toBeNull();
      });
    }
  });

  test('no story preview shows a repository file path', async ({ page, request }) => {
    for (const id of await readStoryIds(request)) {
      await test.step(id, async () => {
        await page.goto('/iframe.html?id=' + id + '&viewMode=story');
        await page.locator('#storybook-root').waitFor();
        const text = await page.locator('body').innerText();
        expect(text.match(INTERNAL_PATH_PATTERN), id).toBeNull();
      });
    }
  });

  for (const storyId of PANEL_STORY_IDS) {
    test(
      storyId + ': the Test Results panel lists cases without file paths',
      async ({ page }) => {
        await page.goto(MANAGER_PATH_PREFIX + storyId);
        await page.getByRole('tab', { name: TEST_RESULTS_TAB }).click();
        const panel = page.getByRole('tabpanel');
        const table = panel.locator('.kn-report__table--cases');
        await expect(table).toBeVisible();
        expect(await table.locator('thead th').allTextContents()).toEqual([
          'Status',
          'Test case',
          'Suite',
          'Runner',
          'Duration',
        ]);
        expect(await table.locator('tbody tr').count()).toBeGreaterThan(0);
        await expect(table.locator('code')).toHaveCount(0);
        const text = await panel.innerText();
        expect(text.match(INTERNAL_PATH_PATTERN), storyId).toBeNull();
      },
    );
  }
});
