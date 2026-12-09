/**
 * How a single `select(id, mode)` call changes the current selection.
 */
export enum SelectMode {
  /** Make the given item the only selected item. */
  Replace = 'replace',
  /** Add the given item to the selection, or remove it when it is already selected. */
  Toggle = 'toggle',
  /** Select every item between the remembered anchor and the given item. */
  Range = 'range',
}
