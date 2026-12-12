import type { ModifierState } from './types';

/**
 * Whether Ctrl, Meta or Alt is held, the modifiers that turn a key into a shortcut. Shift is not
 * one: it changes the character, so Shift+B is still a typed `B`. Not exported from
 * `@wrenkit/keynav/keys`; the core uses it to leave shortcuts alone.
 */
export function hasCommandModifier({
  ctrlKey,
  metaKey,
  altKey,
}: ModifierState): boolean {
  return ctrlKey || metaKey || altKey;
}
