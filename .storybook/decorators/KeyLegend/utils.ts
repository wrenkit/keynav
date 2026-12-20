import { KeynavLayout, KeynavSelection, SelectionModel } from '@core/enums';
import type { KeyLegendContent, KeyLegendGroup } from '@content/keyLegend';
import { FOCUS_TRAP_STORY_TITLE, KEYNAV_STORY_TITLE } from './constants';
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

/**
 * The groups of keys a story's legend shows, in reading order. The useKeynav stories show the keys
 * of their layout, then the keys of the options the Controls panel has turned on. The useFocusTrap
 * story shows the keys of the trap. Any other story, or a layout this does not know, shows none.
 */
export function pickLegendGroups(
  { title, args }: LegendStory,
  content: KeyLegendContent,
): KeyLegendGroup[] {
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
