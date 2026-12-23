import type { KeyFace } from './types';

/** Separates the keys of a combination. */
export const KEY_SEPARATOR = '+';

/** Separates the macOS key from the Windows and Linux key of one modifier. */
export const PLATFORM_SEPARATOR = '/';

/** Separates the four arrows of an arrow set. */
export const ARROW_SEPARATOR = ' ';

/** Joins the spoken names of the keys of a combination. */
export const SPOKEN_KEY_JOINER = ' + ';

/** Joins the spoken names of two keys that do the same thing on different platforms. */
export const SPOKEN_PLATFORM_JOINER = ' or ';

/** Joins the spoken names of the four arrows. */
export const SPOKEN_ARROW_JOINER = ', ';

/** The words that follow a key and are not a key themselves, such as "Arrows with wrap". */
export const KEY_SUFFIX_SEPARATOR = ' with ';

/**
 * The keys whose names differ by platform: the modifier written "Ctrl/Cmd" in the legend content,
 * and "Mod" in the docs. The macOS key comes first, then the Windows and Linux key.
 */
export const PLATFORM_MODIFIER_TOKENS: string[] = ['Ctrl/Cmd', 'Mod'];

/** The macOS modifier, then the Windows and Linux modifier. */
export const PLATFORM_MODIFIER_FACES: KeyFace[] = [
  { glyph: '⌘', text: 'Cmd', label: 'Command on macOS' },
  { text: 'Ctrl', label: 'Control on Windows and Linux' },
];

/** The names that stand for all four arrow keys. */
export const ARROW_SET_TOKENS: string[] = ['Arrow', 'Arrows'];

export const ARROW_UP_FACE: KeyFace = { glyph: '↑', label: 'Up arrow' };
export const ARROW_DOWN_FACE: KeyFace = { glyph: '↓', label: 'Down arrow' };
export const ARROW_LEFT_FACE: KeyFace = { glyph: '←', label: 'Left arrow' };
export const ARROW_RIGHT_FACE: KeyFace = { glyph: '→', label: 'Right arrow' };

/** The four arrows, in reading order. */
export const ARROW_SET_FACES: KeyFace[] = [
  ARROW_UP_FACE,
  ARROW_DOWN_FACE,
  ARROW_LEFT_FACE,
  ARROW_RIGHT_FACE,
];

/**
 * Every other key the docs and the legend name, with the glyph and the word drawn on its keycap.
 * A key that is not listed is drawn as its own text.
 */
export const KEY_FACES: Record<string, KeyFace> = {
  Up: ARROW_UP_FACE,
  Down: ARROW_DOWN_FACE,
  Left: ARROW_LEFT_FACE,
  Right: ARROW_RIGHT_FACE,
  Shift: { glyph: '⇧', text: 'Shift', label: 'Shift' },
  Tab: { glyph: '⇥', text: 'Tab', label: 'Tab' },
  Enter: { glyph: '↵', text: 'Enter', label: 'Enter' },
  'Numpad Enter': { glyph: '↵', text: 'Numpad Enter', label: 'Numpad Enter' },
  Escape: { glyph: '⎋', text: 'Esc', label: 'Escape' },
  Space: { glyph: '␣', text: 'Space', label: 'Space' },
  'Page Up': { glyph: '⇞', text: 'Page Up', label: 'Page Up' },
  'Page Down': { glyph: '⇟', text: 'Page Down', label: 'Page Down' },
  Home: { text: 'Home', label: 'Home' },
  End: { text: 'End', label: 'End' },
  Click: { text: 'Click', label: 'Click' },
  click: { text: 'Click', label: 'Click' },
  ContextMenu: { glyph: '▤', text: 'Menu', label: 'Context menu key' },
  'Context menu': { glyph: '▤', text: 'Menu', label: 'Context menu key' },
};
