/**
 * Where focus goes when a trap activates: an element, or a function that returns one at
 * activation time. A function that returns `null` or `undefined` falls back to the first
 * tabbable element.
 */
export type FocusTrapInitialFocus =
  HTMLElement | (() => HTMLElement | null | undefined);

/**
 * The options of {@link createFocusTrap}. All are optional.
 */
export interface FocusTrapOptions {
  /**
   * Called once each time Escape is pressed while this trap is the active one. The trap does not
   * deactivate itself: the caller decides, usually by calling `deactivate`.
   */
  onDismiss?: () => void;
  /** Where focus goes on activation. The default is the first tabbable element. */
  initialFocus?: FocusTrapInitialFocus;
  /**
   * Whether `deactivate` returns focus to the element that was focused before `activate`.
   * Defaults to `true`.
   */
  returnFocus?: boolean;
}

/**
 * A focus trap created by {@link createFocusTrap}. It keeps Tab and Shift+Tab inside one
 * container and gives Escape a way out, as WCAG 2.1.2 (No Keyboard Trap) requires.
 */
export interface FocusTrap {
  /**
   * Starts trapping and moves focus into the container. Does nothing when the trap is already
   * active. When several traps are active, only the one activated last handles keys.
   *
   * Pass `false` to start trapping without moving focus, for example when a dialog that is
   * already open in server markup hydrates and the page should keep the focus where it is. Tab,
   * Shift+Tab and Escape work the same either way. Defaults to `true`.
   */
  activate(focusOnActivate?: boolean): void;
  /**
   * Stops trapping. The trap activated before this one handles keys again. Returns focus to the
   * element focused before `activate` when `returnFocus` is not `false`. Does nothing when the
   * trap is not active.
   */
  deactivate(): void;
}

/**
 * The entries of a stack of active traps, where only the last one handles keys.
 */
export interface TrapStack<T> {
  /** Adds an entry on top. An entry already in the stack stays where it is. */
  push(entry: T): void;
  /** Removes an entry from anywhere in the stack. An entry that is not in it is ignored. */
  remove(entry: T): void;
  /** Whether the entry is the last one pushed that is still in the stack. */
  isTop(entry: T): boolean;
}
