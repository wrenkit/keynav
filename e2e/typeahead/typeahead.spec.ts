import { test } from '@playwright/test';
import { KeyboardKey } from '@keys/KeyboardKey';
import { expectDomFocus, expectFocused } from '../playground';
import { openStory } from '../storybook';
import {
  FIRST_ITEM,
  ITEMS,
  LETTER_CYCLE,
  PAUSE_MS,
  PLAYGROUND_STORY_ID,
  PREFIX_CASES,
  PROJECTS,
  SENT,
} from './constants';

/** The first characters of an item's label, in lower case, as a person types them. */
const typedFrom = (index: number, length: number): string =>
  ITEMS[index].label.slice(0, length).toLowerCase();

test.beforeEach(async ({ page }) => {
  await openStory(page, PLAYGROUND_STORY_ID);
  // Tab moves focus without telling the hook, so only the DOM focus is asserted here.
  await page.keyboard.press(KeyboardKey.Tab);
  await expectDomFocus(page, ITEMS[FIRST_ITEM]);
});

test.describe('typeahead: typing letters in a real browser', () => {
  test('the same letter pressed again cycles through the items that start with it', async ({
    page,
  }) => {
    for (const expected of LETTER_CYCLE) {
      await page.keyboard.press(typedFrom(SENT, 1));
      await expectFocused(page, ITEMS[expected]);
    }
  });

  for (const { from, length, expected } of PREFIX_CASES) {
    test(`typing "${typedFrom(from, length)}" focuses the item that starts with it`, async ({
      page,
    }) => {
      await page.keyboard.type(typedFrom(from, length));
      await expectFocused(page, ITEMS[expected]);
    });
  }

  test('a pause clears the typed text, so the next letter starts a new search', async ({
    page,
  }) => {
    await page.keyboard.press(typedFrom(SENT, 1));
    await expectFocused(page, ITEMS[SENT]);
    await page.waitForTimeout(PAUSE_MS);
    await page.keyboard.press(typedFrom(PROJECTS, 1));
    await expectFocused(page, ITEMS[PROJECTS]);
  });
});
