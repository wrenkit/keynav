/**
 * The modifier keys of an event. A `KeyboardEvent`, a `MouseEvent` and React's synthetic events
 * all fit, so a predicate reads a key press and a click the same way.
 */
export interface ModifierState {
  /** Whether Ctrl was held. */
  ctrlKey: boolean;
  /** Whether Meta (Cmd on macOS, the Windows key elsewhere) was held. */
  metaKey: boolean;
  /** Whether Alt (Option on macOS) was held. */
  altKey: boolean;
  /** Whether Shift was held. */
  shiftKey: boolean;
}
