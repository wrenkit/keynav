import { KeynavLayout, KeynavSelection, SelectionModel } from '@core/enums';
import type { KeyLegendContent, KeyLegendGroup } from '@content/keyLegend';
import {
  FOCUS_TRAP_STORY_TITLE,
  KEYNAV_STORY_TITLE,
  PLAYGROUND_STORY_NAME,
  STORY_LEGEND_GROUPS,
} from './constants';
import { KeyLegendGroupOptions } from './enums';
import type { LegendStory } from './types';

function isLayout(value: unknown): value is KeynavLayout {
  return Object.values(KeynavLayout).includes(value as KeynavLayout);
}

/** The selection group for the story's selection controls, or none when nothing can be selected. */
function pickSelectionGroups(
  { selection, selectionModel }: LegendStory['args'],
  content: KeyLegendContent,
): KeyLegendGroup[] {
  if (selection === KeynavSelection.Single) return [content.selection.single];
  if (selection !== KeynavSelection.Multiple) return [];
  return [
    selectionModel === SelectionModel.Toggle
      ? content.selection.toggle
      : content.selection.replace,
  ];
}

/** The groups named by `parameters.keyLegend`, in the order the story lists them. */
function resolveGroups(
  requested: readonly KeyLegendGroupOptions[],
  args: LegendStory['args'],
  content: KeyLegendContent,
): KeyLegendGroup[] {
  return requested.flatMap((option): KeyLegendGroup[] => {
    switch (option) {
      case KeyLegendGroupOptions.Layout:
        return isLayout(args.layout) ? [content.layouts[args.layout]] : [];
      case KeyLegendGroupOptions.Vertical:
        return [content.layouts[KeynavLayout.Vertical]];
      case KeyLegendGroupOptions.Horizontal:
        return [content.layouts[KeynavLayout.Horizontal]];
      case KeyLegendGroupOptions.Grid:
        return [content.layouts[KeynavLayout.Grid]];
      case KeyLegendGroupOptions.Spatial:
        return [content.layouts[KeynavLayout.Spatial]];
      case KeyLegendGroupOptions.Typeahead:
        return [content.typeahead];
      case KeyLegendGroupOptions.Selection:
        return pickSelectionGroups(args, content);
      case KeyLegendGroupOptions.Item:
        return [content.item];
      case KeyLegendGroupOptions.Editing:
        return [content.editing];
      case KeyLegendGroupOptions.FocusTrap:
        return [content.focusTrap];
      default:
        return [];
    }
  });
}

/**
 * The groups of keys a story's legend shows, in reading order.
 *
 * A story that sets `parameters.keyLegend` shows exactly those groups. Otherwise the useKeynav
 * Playground shows the keys of its layout, then the keys of the options the Controls panel has
 * turned on; the other playgrounds listed by name show only the keys of their own demo; and the
 * useFocusTrap Playground shows the keys of the trap. Any other story shows none.
 */
export function pickLegendGroups(
  { title, name, args, groups }: LegendStory,
  content: KeyLegendContent,
): KeyLegendGroup[] {
  if (groups) return resolveGroups(groups, args, content);
  if (
    name !== undefined &&
    name !== PLAYGROUND_STORY_NAME &&
    STORY_LEGEND_GROUPS[name]
  ) {
    return resolveGroups(STORY_LEGEND_GROUPS[name], args, content);
  }
  if (title === FOCUS_TRAP_STORY_TITLE) return [content.focusTrap];
  if (title !== KEYNAV_STORY_TITLE || !isLayout(args.layout)) return [];
  return [
    content.layouts[args.layout],
    ...(args.typeahead === false ? [] : [content.typeahead]),
    ...pickSelectionGroups(args, content),
    content.item,
    ...(args.editing === true ? [content.editing] : []),
  ];
}
