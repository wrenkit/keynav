import type { KeynavLayout } from '@core/enums';

/** One line of a legend: the keys that do it, and what happens. */
export interface KeyLegendRow {
  /** Keys that do the same thing, each shown as its own key cap. A chord is one entry: `Ctrl+A`. */
  keys: string[];
  /** What the keys do. */
  behavior: string;
}

/** A titled list of rows, shown as one table. */
export interface KeyLegendGroup {
  title: string;
  rows: KeyLegendRow[];
}

/** The text around the rows, which is the same in every group. */
export interface KeyLegendLabels {
  /** The name of the legend as a whole. */
  heading: string;
  /** The line under the heading that says the legend is scoped to the demo. */
  subtitle: string;
  /** The header of the column that holds the keys. */
  keyColumn: string;
  /** The header of the column that says what the keys do. */
  behaviorColumn: string;
  /** Put between keys that do the same thing, such as `Down` and `Right`. */
  alternativeSeparator: string;
}

/** The selection groups, one per way selection can be set up. */
export interface KeyLegendSelection {
  /** Single selection: one item, which follows focus. */
  single: KeyLegendGroup;
  /** Multiple selection in the replace model, the desktop model. */
  replace: KeyLegendGroup;
  /** Multiple selection in the toggle model, the checkbox model. */
  toggle: KeyLegendGroup;
}

/** The whole legend content file. Every group is keys the library handles, in its own words. */
export interface KeyLegendContent extends KeyLegendLabels {
  /** What the arrows and Home and End do, for each layout. */
  layouts: Record<KeynavLayout, KeyLegendGroup>;
  /** Typing letters to jump. Shown while typeahead is on. */
  typeahead: KeyLegendGroup;
  selection: KeyLegendSelection;
  /** Enter, F2 and the menu keys, which call the item callbacks. */
  item: KeyLegendGroup;
  /** What happens while focus is in a text field inside an item. */
  editing: KeyLegendGroup;
  /** Tab, Shift+Tab and Escape inside a dialog with a focus trap. */
  focusTrap: KeyLegendGroup;
}
