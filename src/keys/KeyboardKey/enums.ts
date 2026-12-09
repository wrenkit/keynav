/**
 * Keys that keynav reacts to.
 *
 * Every value is the matching `KeyboardEvent.code`. For all members except `Space`
 * and `NumpadEnter` it is also the `KeyboardEvent.key` value (`key` is `' '` for the
 * space bar and `'Enter'` for both Enter keys), so read `code` for those two.
 */
export enum KeyboardKey {
  ArrowUp = 'ArrowUp',
  ArrowDown = 'ArrowDown',
  ArrowLeft = 'ArrowLeft',
  ArrowRight = 'ArrowRight',
  Home = 'Home',
  End = 'End',
  PageUp = 'PageUp',
  PageDown = 'PageDown',
  /** The main Enter key. */
  Enter = 'Enter',
  /** The Enter key on the numeric keypad (`code` only; `key` is `'Enter'`). */
  NumpadEnter = 'NumpadEnter',
  /** The space bar (`code` only; `key` is `' '`). */
  Space = 'Space',
  Escape = 'Escape',
  Tab = 'Tab',
  F2 = 'F2',
  F10 = 'F10',
  ContextMenu = 'ContextMenu',
}
