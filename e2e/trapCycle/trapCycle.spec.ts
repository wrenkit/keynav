import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { KeyboardKey } from '@keys/KeyboardKey';
import { openStory } from '../storybook';
import { focusTrapContent } from './content';
import { LAPS_PRESSES, TRAP_STORY_ID } from './constants';

const { openLabel, dialog: dialogContent } = focusTrapContent;
const { Tab, Enter, Escape } = KeyboardKey;

const button = (page: Page, name: string): Locator =>
  page.getByRole('button', { name });
const field = (page: Page): Locator =>
  page.getByRole('textbox', { name: dialogContent.fieldLabel });
// The dialog is found by role alone: in Firefox 159, Playwright 1.65.2 crashes the page when it
// computes this dialog's accessible name. The heading check below stands in for the name.
const dialog = (page: Page): Locator => page.getByRole('dialog');

/** Tabs to the opener and opens the dialog from the keyboard. */
async function openFromKeyboard(page: Page): Promise<void> {
  await openStory(page, TRAP_STORY_ID);
  await page.keyboard.press(Tab);
  await expect(button(page, openLabel)).toBeFocused();
  await page.keyboard.press(Enter);
  await expect(dialog(page)).toBeVisible();
  await expect(
    dialog(page).getByRole('heading', { name: dialogContent.title }),
  ).toBeVisible();
}

test.describe('focus trap: Tab, Shift+Tab and Escape in a real dialog', () => {
  test('opens on the text field and Tab and Shift+Tab cycle through the three controls', async ({
    page,
  }) => {
    await openFromKeyboard(page);
    await expect(field(page)).toBeFocused();

    await page.keyboard.press(Tab);
    await expect(button(page, dialogContent.saveLabel)).toBeFocused();
    await page.keyboard.press(Tab);
    await expect(button(page, dialogContent.closeLabel)).toBeFocused();
    await page.keyboard.press(Tab);
    await expect(field(page)).toBeFocused();

    await page.keyboard.press(`Shift+${Tab}`);
    await expect(button(page, dialogContent.closeLabel)).toBeFocused();
    await page.keyboard.press(`Shift+${Tab}`);
    await expect(button(page, dialogContent.saveLabel)).toBeFocused();
    await page.keyboard.press(`Shift+${Tab}`);
    await expect(field(page)).toBeFocused();
  });

  test('focus stays inside the dialog over several laps in both directions', async ({
    page,
  }) => {
    await openFromKeyboard(page);
    for (const press of [Tab, `Shift+${Tab}`]) {
      for (let count = 0; count < LAPS_PRESSES; count += 1) {
        await page.keyboard.press(press);
        await expect(dialog(page).locator(':focus')).toHaveCount(1);
      }
    }
  });

  for (const [name, target] of [
    ['the text field', field],
    ['Save', (page: Page) => button(page, dialogContent.saveLabel)],
    ['Close', (page: Page) => button(page, dialogContent.closeLabel)],
  ] as const) {
    test(`Escape from ${name} closes the dialog and returns focus to the opener`, async ({
      page,
    }) => {
      await openFromKeyboard(page);
      await target(page).focus();
      await page.keyboard.press(Escape);
      await expect(dialog(page)).toBeHidden();
      await expect(button(page, openLabel)).toBeFocused();
    });
  }
});
