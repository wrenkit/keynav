import type { ModifierState } from '../modifiers';

/** A key press as the action key checks read it: the key, the physical code and the modifiers. */
export interface ActionKeyEvent extends ModifierState {
  /** The `KeyboardEvent.key` value. */
  key: string;
  /** The `KeyboardEvent.code` value. */
  code: string;
}
