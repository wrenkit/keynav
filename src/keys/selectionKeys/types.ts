import type { ModifierState } from '../modifiers';

/** An event that carries modifier keys: a key press or a click. */
export type SelectionModifierEvent = ModifierState;

/** A key press the select-all check reads: the `key` and the modifiers. */
export interface SelectAllEvent extends ModifierState {
  /** The `KeyboardEvent.key` value, which is `a` or `A` for the letter. */
  key: string;
}
