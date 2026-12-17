import { expect, test } from '@playwright/test';
import { KeyboardKey } from '@keys/KeyboardKey';
import { expectDomFocus, expectFocused } from '../playground';
import { openStory } from '../storybook';
import {
  CASES,
  FIRST_ITEM,
  GRID_ARGS,
  GRID_SELECTOR,
  ITEMS,
  PLAYGROUND_STORY_ID,
} from './constants';
import { clipGridToRows } from './utils';

test.describe('grid: Page Up and Page Down by the rows that fit', () => {
  for (const { visibleRows, start, steps } of CASES) {
    test(`a grid ${visibleRows} rows tall moves ${visibleRows} rows at a time`, async ({
      page,
    }) => {
      await openStory(page, PLAYGROUND_STORY_ID, GRID_ARGS);
      await clipGridToRows(page, visibleRows);
      const grid = page.locator(GRID_SELECTOR);
      const { scrollHeight, clientHeight } = await grid.evaluate(
        ({ scrollHeight, clientHeight }) => ({ scrollHeight, clientHeight }),
      );
      expect(scrollHeight).toBeGreaterThan(clientHeight);

      // Tab moves focus without telling the hook, so only the DOM focus is asserted here.
      await page.keyboard.press(KeyboardKey.Tab);
      await expectDomFocus(page, ITEMS[FIRST_ITEM]);
      for (const { key, expected } of [...start, ...steps]) {
        await page.keyboard.press(key);
        await expectFocused(page, ITEMS[expected]);
      }
    });
  }
});
