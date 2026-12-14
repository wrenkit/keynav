import { expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { playgroundContent } from './content';
import { FOCUSED_READOUT_SELECTOR } from './constants';
import type { ExpectedItem } from './types';

const { focusedReadout } = playgroundContent;

/** Asserts that the item has DOM focus, whatever the story's readout says. */
export async function expectDomFocus(
  page: Page,
  { label }: ExpectedItem,
): Promise<void> {
  await expect(page.locator(':focus')).toHaveText(label);
}

/**
 * Asserts that the item has DOM focus and that the story's own readout names its id, so the
 * element the browser focused and the one the hook believes is focused cannot drift apart.
 */
export async function expectFocused(
  page: Page,
  { id, label }: ExpectedItem,
): Promise<void> {
  await expectDomFocus(page, { id, label });
  await expect(page.locator(FOCUSED_READOUT_SELECTOR).first()).toHaveText(
    `${focusedReadout.label}: ${id}`,
  );
}
