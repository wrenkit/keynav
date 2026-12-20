import { KeynavLayout } from '@core/enums';
import { KeyboardKey } from '@keys/KeyboardKey';
import type { LinearKeys, LinearLayout, LinearStep } from './types';

/** Step to the next item. */
export const LINEAR_STEP_NEXT: LinearStep = 1;

/** Step to the previous item. */
export const LINEAR_STEP_PREVIOUS: LinearStep = -1;

/** The key that jumps to the first enabled item, in every linear layout. */
export const LINEAR_FIRST_KEY: KeyboardKey = KeyboardKey.Home;

/** The key that jumps to the last enabled item, in every linear layout. */
export const LINEAR_LAST_KEY: KeyboardKey = KeyboardKey.End;

/** The arrow keys of each linear layout when it reads left to right. */
export const LINEAR_KEYS: Record<LinearLayout, LinearKeys> = {
  [KeynavLayout.Vertical]: {
    next: KeyboardKey.ArrowDown,
    previous: KeyboardKey.ArrowUp,
  },
  [KeynavLayout.Horizontal]: {
    next: KeyboardKey.ArrowRight,
    previous: KeyboardKey.ArrowLeft,
  },
};
