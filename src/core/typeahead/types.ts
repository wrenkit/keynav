/**
 * What one typeahead key press reads from the collection.
 */
export interface TypeaheadSearch {
  /** Every item id, in document order. */
  ids: readonly string[];
  /** Ids that keep their place but never receive focus. */
  disabled: ReadonlySet<string>;
  /** The focused id, or `null` when no item is current. The search starts from it. */
  currentId: string | null;
  /**
   * Returns the name of an item, which the typed prefix is matched against. Without it, the
   * trimmed text content of the item's element is the name.
   */
  getItemText?: (id: string) => string;
  /** The registered element of an item, or `undefined` when it has none. */
  getElement: (id: string) => HTMLElement | undefined;
  /** How long a pause, in milliseconds, empties the typed prefix. */
  timeoutMs: number;
}

/**
 * A typed-prefix buffer for one collection, created by {@link createTypeahead}.
 */
export interface Typeahead {
  /**
   * The id a key press moves focus to, or `null` when the key is not a typeahead character or no
   * enabled item starts with the typed prefix.
   *
   * A character is added to the prefix and restarts the reset timer, so this call has an effect:
   * asking again with the same event object returns the first answer without typing the
   * character twice. A key that is not a character changes nothing.
   *
   * A single character, or one character repeated, searches from the item after the focused one
   * and cycles through the items that start with it. A longer prefix searches from the focused
   * item, so it stays when it still matches. Either way the search wraps to the start of the
   * list.
   */
  getTargetId(event: KeyboardEvent, search: TypeaheadSearch): string | null;
  /** Empties the prefix and clears the timer. */
  reset(): void;
  /** Empties the prefix, clears the timer, and ignores every later key. */
  destroy(): void;
}
