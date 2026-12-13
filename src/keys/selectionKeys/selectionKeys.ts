import { isMacPlatform } from '../platform';
import { SELECT_ALL_CHARACTER } from './constants';
import type { SelectAllEvent, SelectionModifierEvent } from './types';

/**
 * Whether the modifier that toggles one item in a selection is held: Meta (Cmd) on macOS and
 * iOS, Ctrl everywhere else. Reads a key press or a click.
 *
 * @param isMac Whether to use the macOS rule. Defaults to the platform of this browser, read
 * when this is called; pass it to decide for yourself, for example in a test.
 */
export function isToggleModifier(
  { ctrlKey, metaKey }: SelectionModifierEvent,
  isMac: boolean = isMacPlatform(),
): boolean {
  return isMac ? metaKey : ctrlKey;
}

/** Whether Shift, the modifier that selects a range, is held. Reads a key press or a click. */
export function isRangeModifier({ shiftKey }: SelectionModifierEvent): boolean {
  return shiftKey;
}

/**
 * Whether a key press is select all: the toggle modifier (Cmd on macOS, Ctrl elsewhere) with the
 * letter A, and no Shift or Alt. It reads `key`, so the shortcut follows the keyboard layout.
 *
 * @param isMac Whether to use the macOS rule. Defaults to the platform of this browser.
 */
export function isSelectAllKey(
  event: SelectAllEvent,
  isMac: boolean = isMacPlatform(),
): boolean {
  return (
    isToggleModifier(event, isMac) &&
    !event.shiftKey &&
    !event.altKey &&
    event.key.toLowerCase() === SELECT_ALL_CHARACTER
  );
}
