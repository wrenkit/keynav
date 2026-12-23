import { expect, test } from '@playwright/test';
import {
  CONTENT_CONTROL_NAMES,
  CONTROLS_BY_STORY,
  ITEM,
  MANAGER_PATH_PREFIX,
  PREVIEW_IFRAME,
} from './constants';

test.describe('Actions and Controls panels of the playgrounds', () => {
  test('ArrowDown in the Selection playground logs to the Actions panel', async ({
    page,
  }) => {
    await page.goto(`${MANAGER_PATH_PREFIX}react-usekeynav--selection`);
    await page.getByRole('tab', { name: /^Actions/ }).click();
    const frame = page.frameLocator(PREVIEW_IFRAME);
    await expect(frame.locator(ITEM).first()).toBeVisible();
    await frame.locator(ITEM).first().click();
    await page.keyboard.press('ArrowDown');
    const panel = page.getByRole('tabpanel');
    await expect(panel).toContainText('onFocusedIdChange');
    await expect(panel).toContainText('onSelectedIdsChange');
  });

  test('Escape in the vanilla dialog logs to the Actions panel', async ({ page }) => {
    await page.goto(`${MANAGER_PATH_PREFIX}core-createfocustrap--vanilla-dialog-trap`);
    await page.getByRole('tab', { name: /^Actions/ }).click();
    const frame = page.frameLocator(PREVIEW_IFRAME);
    await frame.locator('[data-vanilla-core] button').first().click();
    await expect(frame.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    const panel = page.getByRole('tabpanel');
    await expect(panel).toContainText('onOpen');
    await expect(panel).toContainText('onEscape');
    await expect(panel).toContainText('onClose');
  });

  for (const [storyId, expected] of Object.entries(CONTROLS_BY_STORY)) {
    test(`${storyId} shows only its library option controls`, async ({ page }) => {
      await page.goto(`${MANAGER_PATH_PREFIX}${storyId}`);
      await page.getByRole('tab', { name: /^Controls/ }).click();
      const panel = page.getByRole('tabpanel');
      await expect(panel.locator('table tbody tr').first()).toBeVisible();
      // The panel can list the inferred props for a moment before the story's argTypes
      // hide them, so wait until the visible controls settle on the expected options.
      await expect
        .poll(async () =>
          (await panel.locator('table tbody tr td:first-child').allTextContents())
            .map((name) => name.trim())
            .filter((name) => name !== '' && !name.startsWith('Hide ')),
        )
        .toEqual(expected);
      const names = (
        await panel.locator('table tbody tr td:first-child').allTextContents()
      )
        .map((name) => name.trim())
        .filter((name) => name !== '' && !name.startsWith('Hide '));
      for (const content of CONTENT_CONTROL_NAMES) {
        expect(names, `content control ${content}`).not.toContain(content);
      }
    });
  }
});
