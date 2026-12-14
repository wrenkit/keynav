import { expect, test } from '@playwright/test';
import { KeyboardKey } from '@keys/KeyboardKey';
import { expectDomFocus, expectFocused } from '../playground';
import { openStory } from '../storybook';
import {
  COLUMN_INDICES,
  FIRST_TILE,
  MASONRY_ARGS,
  MASONRY_STORY_ID,
  TILES,
  WALK,
  WRAP_ARGS,
  WRAP_WALK,
} from './constants';
import { readColumnIndices } from './utils';

test.describe('masonry: arrow keys on real layout', () => {
  test('the browser lays the tiles out in the columns the walk expects', async ({
    page,
  }) => {
    await openStory(page, MASONRY_STORY_ID, MASONRY_ARGS);
    expect(await readColumnIndices(page)).toEqual(COLUMN_INDICES);
  });

  test('Tab enters on the first tile, then every key reaches the exact tile', async ({
    page,
  }) => {
    await openStory(page, MASONRY_STORY_ID, MASONRY_ARGS);
    // Tab moves focus without telling the hook, so only the DOM focus is asserted here.
    await page.keyboard.press(KeyboardKey.Tab);
    await expectDomFocus(page, TILES[FIRST_TILE]);
    for (const { key, expected } of WALK) {
      await page.keyboard.press(key);
      await expectFocused(page, TILES[expected]);
    }
  });

  test('with wrap, an arrow with nothing ahead jumps to the opposite edge', async ({
    page,
  }) => {
    await openStory(page, MASONRY_STORY_ID, WRAP_ARGS);
    // Tab moves focus without telling the hook, so only the DOM focus is asserted here.
    await page.keyboard.press(KeyboardKey.Tab);
    await expectDomFocus(page, TILES[FIRST_TILE]);
    for (const { key, expected } of WRAP_WALK) {
      await page.keyboard.press(key);
      await expectFocused(page, TILES[expected]);
    }
  });
});
