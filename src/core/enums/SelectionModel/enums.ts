/**
 * How keyboard focus changes relate to selection when several items can be selected.
 */
export enum SelectionModel {
  /** Moving focus without a modifier replaces the selection; Shift extends a range, Ctrl or Cmd toggles. */
  Replace = 'replace',
  /** Arrows move focus only; Space toggles the focused item. */
  Toggle = 'toggle',
}
