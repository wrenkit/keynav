/**
 * The key groups a story can ask its legend for, through `parameters.keyLegend`. `Layout` is the
 * group of the layout in the story's `layout` arg, and `Selection` the group of its
 * `selection` and `selectionModel` args, so a legend follows the Controls panel.
 */
export enum KeyLegendGroupOptions {
  Layout = 'layout',
  Vertical = 'vertical',
  Horizontal = 'horizontal',
  Grid = 'grid',
  Spatial = 'spatial',
  Typeahead = 'typeahead',
  Selection = 'selection',
  Item = 'item',
  Editing = 'editing',
  FocusTrap = 'focusTrap',
}
