import { KeyboardKey } from '@keys/KeyboardKey';

/** The outline style that means no outline is drawn. */
export const NO_OUTLINE_STYLE = 'none';

/** An outline is only visible when it is wider than this, in CSS pixels. */
export const MIN_OUTLINE_WIDTH_PX = 0;

/** The alpha of a fully transparent color. */
export const TRANSPARENT_ALPHA = 0;

/** The key that moves focus into the story. */
export const FOCUS_KEY = KeyboardKey.Tab;

/** Switches every focus outline off, to prove the check can fail. */
export const OUTLINE_RESET_CSS = '*:focus-visible { outline: none !important; }';
