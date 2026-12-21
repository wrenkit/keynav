import { KeyLegendGroupOptions } from './enums';

/** The title of the useKeynav stories, whose legend follows their layout and selection controls. */
export const KEYNAV_STORY_TITLE = 'React/useKeynav';

/** The title of the useFocusTrap story, whose legend is the keys of the trap. */
export const FOCUS_TRAP_STORY_TITLE = 'React/useFocusTrap';

/** Joins the legend heading and the story name in the region's accessible name. */
export const LEGEND_NAME_SEPARATOR = ', ';

/**
 * The groups each playground shows when it sets no `parameters.keyLegend`: the keys of its own
 * demo and nothing else. The useKeynav Playground is not listed, because its legend follows its
 * controls, and neither is the useFocusTrap Playground, which always shows the trap keys.
 */
export const STORY_LEGEND_GROUPS: Record<string, KeyLegendGroupOptions[]> = {
  'Vertical List': [KeyLegendGroupOptions.Vertical],
  'Horizontal Toolbar': [KeyLegendGroupOptions.Horizontal],
  Grid: [KeyLegendGroupOptions.Grid],
  Masonry: [
    KeyLegendGroupOptions.Spatial,
    KeyLegendGroupOptions.Typeahead,
    KeyLegendGroupOptions.Item,
  ],
  Typeahead: [KeyLegendGroupOptions.Vertical, KeyLegendGroupOptions.Typeahead],
  Selection: [KeyLegendGroupOptions.Layout, KeyLegendGroupOptions.Selection],
  Editing: [
    KeyLegendGroupOptions.Vertical,
    KeyLegendGroupOptions.Item,
    KeyLegendGroupOptions.Editing,
  ],
  'Dynamic Items': [KeyLegendGroupOptions.Vertical],
  'Nested Dialogs': [KeyLegendGroupOptions.FocusTrap],
};

/** The groups of the full controls playground when its controls give no layout. */
export const PLAYGROUND_STORY_NAME = 'Playground';
