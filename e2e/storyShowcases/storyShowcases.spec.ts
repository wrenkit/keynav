import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { openStory } from '../storybook';
import { DIALOG, ITEM, MAX_STEPS, VANILLA_ROOT } from './constants';
import { coreContent, showcaseContent } from './content';

/**
 * Moves focus to an item by name with the arrow keys, starting from the first item, so the
 * collection knows which item has focus before the test's own keys.
 */
async function focusItem(page: Page, label: string, key = 'ArrowDown'): Promise<void> {
  await page.locator(ITEM).first().click();
  for (let step = 0; step < MAX_STEPS; step += 1) {
    if ((await page.locator(':focus').textContent())?.trim() === label) return;
    await page.keyboard.press(key);
  }
  await expectFocused(page, label);
}

async function expectFocused(page: Page, label: string): Promise<void> {
  await expect(page.locator(':focus')).toHaveText(label);
}

const [inbox, drafts, , , , spam, trash] = coreContent.list.items.map(
  ({ label }) => label,
);

test.describe('Core vanilla playgrounds, built on the core without React hooks', () => {
  test('Vanilla List: arrows, Home and End move focus, and it does not wrap', async ({
    page,
  }) => {
    await openStory(page, 'core-createkeynav--vanilla-list');
    await expect(page.locator(VANILLA_ROOT)).toBeVisible();
    await focusItem(page, inbox);
    await page.keyboard.press('ArrowDown');
    await expectFocused(page, drafts);
    await page.keyboard.press('End');
    await expectFocused(page, trash);
    await page.keyboard.press('ArrowDown');
    await expectFocused(page, trash);
    await page.keyboard.press('Home');
    await expectFocused(page, inbox);
  });

  test('Vanilla Grid: Right and Down move across rows', async ({ page }) => {
    await openStory(page, 'core-createkeynav--vanilla-grid');
    await expect(page.locator(VANILLA_ROOT)).toBeVisible();
    const labels = coreContent.grid.items.map(({ label }) => label);
    await focusItem(page, labels[0]);
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowDown');
    await expectFocused(page, labels[1 + coreContent.grid.columns]);
  });

  test('Vanilla Spatial: arrows go to the nearest tile', async ({ page }) => {
    await openStory(page, 'core-createkeynav--vanilla-spatial');
    await expect(page.locator(VANILLA_ROOT)).toBeVisible();
    const tiles = coreContent.spatial.tiles.map(({ label }) => label);
    await focusItem(page, tiles[0]);
    await page.keyboard.press('ArrowRight');
    await expect(page.locator(':focus')).toHaveClass(/keynav-playground__item/);
    await expect(page.locator(':focus')).not.toHaveText(tiles[0]);
  });

  test('Vanilla Selection and Typeahead: Shift+Arrow selects a range, typing jumps', async ({
    page,
  }) => {
    await openStory(page, 'core-createkeynav--vanilla-selection-and-typeahead');
    const labels = coreContent.selection.items.map(({ label }) => label);
    await focusItem(page, labels[0]);
    await page.keyboard.press('Shift+ArrowDown');
    await page.keyboard.press('Shift+ArrowDown');
    await expect(page.locator(`${ITEM}[aria-selected="true"]`)).toHaveCount(3);
    await page.keyboard.press('b');
    await expectFocused(page, 'Banana');
  });

  test('Vanilla Dialog Trap: Tab stays inside, Escape closes and returns focus', async ({
    page,
  }) => {
    await openStory(page, 'core-createfocustrap--vanilla-dialog-trap');
    const opener = page.getByRole('button', { name: coreContent.trap.openLabel });
    await opener.click();
    // Found by class and title text: in Firefox, asking for a dialog by its accessible
    // name can crash the page while focus moves inside a modal dialog.
    const dialog = page.locator(DIALOG).filter({
      has: page.locator('.focus-trap-demo__title', { hasText: coreContent.trap.title }),
    });
    await expect(dialog).toBeVisible();
    for (let step = 0; step < 6; step += 1) {
      await page.keyboard.press('Tab');
      await expect(dialog.locator(':focus')).toHaveCount(1);
    }
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(opener).toBeFocused();
  });
});

test.describe('React showcase playgrounds', () => {
  test('Vertical List: skips the disabled item', async ({ page }) => {
    await openStory(page, 'react-usekeynav--vertical-list');
    const labels = showcaseContent.vertical.items.map(({ label }) => label);
    await focusItem(page, labels[4]);
    await expectFocused(page, labels[4]);
    await page.keyboard.press('ArrowDown');
    await expect(page.locator(':focus')).not.toHaveText(spam);
    await expectFocused(page, labels[6]);
  });

  test('Horizontal Toolbar: ArrowRight moves to the next button', async ({ page }) => {
    await openStory(page, 'react-usekeynav--horizontal-toolbar');
    const labels = showcaseContent.toolbar.items.map(({ label }) => label);
    await focusItem(page, labels[0]);
    await page.keyboard.press('ArrowRight');
    await expectFocused(page, labels[1]);
  });

  test('Grid: ArrowDown moves one row down', async ({ page }) => {
    await openStory(page, 'react-usekeynav--grid');
    const labels = showcaseContent.grid.items.map(({ label }) => label);
    await focusItem(page, labels[0]);
    await page.keyboard.press('ArrowDown');
    await expectFocused(page, labels[showcaseContent.grid.columns]);
  });

  test('Typeahead: typing a prefix moves to the matching item', async ({ page }) => {
    await openStory(page, 'react-usekeynav--typeahead');
    await focusItem(page, showcaseContent.typeahead.items[0].label);
    await page.keyboard.type('pe');
    await expectFocused(page, 'Peach');
    await expect(
      page.locator('output', { hasText: showcaseContent.typeaheadReadout.label }),
    ).toContainText('pe');
  });

  test('Selection: Shift+ArrowDown selects a range, Ctrl+A selects all', async ({
    page,
  }) => {
    await openStory(page, 'react-usekeynav--selection');
    const items = showcaseContent.selection.items;
    await focusItem(page, items[0].label);
    await page.keyboard.press('Shift+ArrowDown');
    await expect(page.locator(`${ITEM}[aria-selected="true"]`)).toHaveCount(2);
    await page.keyboard.press('Control+a');
    await expect(page.locator(`${ITEM}[aria-selected="true"]`)).toHaveCount(
      items.length,
    );
  });

  test('Dynamic Items: removing the focused item moves focus to the next one', async ({
    page,
  }) => {
    await openStory(page, 'react-usekeynav--dynamic-items-story');
    const labels = showcaseContent.dynamic.items.map(({ label }) => label);
    await focusItem(page, labels[2]);
    await expectFocused(page, labels[2]);
    await page
      .getByRole('button', { name: showcaseContent.dynamic.removeLabel })
      .click();
    await expect(page.locator(ITEM, { hasText: labels[2] })).toHaveCount(0);
    await expectFocused(page, labels[3]);
  });

  test('Nested Dialogs: Tab stays in the top dialog, Escape closes one at a time', async ({
    page,
  }) => {
    await openStory(page, 'react-usefocustrap--nested-dialogs-story');
    const { nested } = showcaseContent;
    await page.getByRole('button', { name: nested.openLabel }).click();
    const outer = page.locator(`${DIALOG}:not(.focus-trap-demo__dialog--nested)`);
    await expect(outer).toBeVisible();
    await page.getByRole('button', { name: nested.outer.openInnerLabel }).click();
    const inner = page.locator('.focus-trap-demo__dialog--nested');
    await expect(inner).toBeVisible();
    await expect(inner.locator('.focus-trap-demo__title')).toHaveText(
      nested.inner.title,
    );
    await expect(outer.locator('> .focus-trap-demo__title')).toHaveText(
      nested.outer.title,
    );
    for (let step = 0; step < 5; step += 1) {
      await page.keyboard.press('Tab');
      await expect(inner.locator(':focus')).toHaveCount(1);
    }
    await page.keyboard.press('Escape');
    await expect(inner).toHaveCount(0);
    await expect(
      page.getByRole('button', { name: nested.outer.openInnerLabel }),
    ).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(outer).toHaveCount(0);
    await expect(page.getByRole('button', { name: nested.openLabel })).toBeFocused();
  });
});
