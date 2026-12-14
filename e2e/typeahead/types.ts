/** Typed text and the index of the item that must have focus once it is typed. */
export interface TypeaheadCase {
  /** The index of the item the typed text is taken from. */
  from: number;
  /** How many characters of that item's label are typed. */
  length: number;
  /** The index of the item that must have focus. */
  expected: number;
}
