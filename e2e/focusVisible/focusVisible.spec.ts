import { expect, test } from '@playwright/test';
import { openStory, readStoryIds } from '../storybook';
import { FOCUS_KEY, OUTLINE_RESET_CSS } from './constants';
import { isOutlineVisible, readFocusedOutline } from './utils';

test.describe('focus visible (WCAG 2.4.7): the focused item has an outline in every story', () => {
  test('every story is checked', async ({ request }) => {
    expect((await readStoryIds(request)).length).toBeGreaterThan(0);
  });

  test('the check can fail: with outlines switched off it finds none', async ({
    page,
    request,
  }) => {
    const [id] = await readStoryIds(request);
    await openStory(page, id);
    await page.addStyleTag({ content: OUTLINE_RESET_CSS });
    await page.keyboard.press(FOCUS_KEY);
    expect(isOutlineVisible(await readFocusedOutline(page))).toBe(false);
  });

  test('Tab focuses an item that shows an outline, in each story', async ({
    page,
    request,
  }) => {
    for (const id of await readStoryIds(request)) {
      await test.step(id, async () => {
        await openStory(page, id);
        await page.keyboard.press(FOCUS_KEY);
        await expect(page.locator(':focus-visible')).toHaveCount(1);
        const outline = await readFocusedOutline(page);
        expect
          .soft(isOutlineVisible(outline), `${id}: ${JSON.stringify(outline)}`)
          .toBe(true);
      });
    }
  });
});
