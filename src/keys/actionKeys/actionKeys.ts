import { KeyboardKey } from '../KeyboardKey';
import { hasCommandModifier } from '../modifiers';
import type { ActionKeyEvent } from './types';

/** Whether the event is the key `name`, by `key` or by `code`, whichever the browser filled in. */
function isKey({ key, code }: ActionKeyEvent, name: KeyboardKey): boolean {
  return key === name || code === name;
}

/**
 * Whether a key press activates the focused item: Enter on the main keyboard or the numeric
 * keypad. Both Enter keys report `key` as `Enter`, and only the keypad one has the code
 * `NumpadEnter`, so both fields are read. Modifiers are ignored. Space is not an activation key.
 */
export function isActivationKey(event: ActionKeyEvent): boolean {
  return isKey(event, KeyboardKey.Enter) || isKey(event, KeyboardKey.NumpadEnter);
}

/** Whether a key press asks to rename the focused item: F2, with any modifiers. */
export function isRenameKey(event: ActionKeyEvent): boolean {
  return isKey(event, KeyboardKey.F2);
}

/**
 * Whether a key press asks for the context menu of the focused item: the ContextMenu key, or
 * Shift+F10 with no Ctrl, Meta or Alt. F10 without Shift is not a menu key.
 */
export function isMenuKey(event: ActionKeyEvent): boolean {
  return (
    isKey(event, KeyboardKey.ContextMenu) ||
    (isKey(event, KeyboardKey.F10) && event.shiftKey && !hasCommandModifier(event))
  );
}
