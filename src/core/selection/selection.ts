import { KeyboardKey } from '@keys/KeyboardKey';
import { isRangeModifier, isSelectAllKey, isToggleModifier } from '@keys/selectionKeys';
import { KeynavSelection, SelectionModel, SelectMode } from '../enums';
import type { Selection } from './types';
import {
  canSelect,
  getOrderedIds,
  getRangeIds,
  isSameIds,
  pruneSelection,
} from './utils';

/**
 * Creates the selected ids and the range anchor of one collection, starting from `initialIds`
 * (which the caller has already fitted to the collection).
 */
export function createSelection(initialIds: readonly string[] = []): Selection {
  let selectedIds: readonly string[] = [...initialIds];
  let anchorId: string | null = null;

  const unit: Selection = {
    get selectedIds() {
      return selectedIds;
    },
    get anchorId() {
      return anchorId;
    },
    select(id, mode, { ids, disabled, selection }) {
      if (!canSelect(id, ids, disabled, selection)) return selectedIds;
      const multiple = selection === KeynavSelection.Multiple;
      if (multiple && mode === SelectMode.Range) {
        anchorId = anchorId !== null && ids.includes(anchorId) ? anchorId : id;
        return getRangeIds(ids, disabled, anchorId, id);
      }
      anchorId = id;
      if (mode !== SelectMode.Toggle) return [id];
      const selected = selectedIds.includes(id);
      if (!multiple) return selected ? [] : [id];
      return getOrderedIds(
        ids,
        selected ? selectedIds.filter((other) => other !== id) : [...selectedIds, id],
      );
    },
    handleKey(event, targetId, context) {
      const { ids, selection, selectionModel, currentId } = context;
      if (selection !== KeynavSelection.Multiple) return undefined;
      const toggleModel = selectionModel === SelectionModel.Toggle;
      const toggleModifier = isToggleModifier(event);
      // The toggle modifier wins over Shift.
      const range = isRangeModifier(event) && !toggleModifier;
      /** The range from the anchor, or from the item the key starts from when there is none. */
      const selectRange = (id: string) => {
        if (anchorId === null || !ids.includes(anchorId)) anchorId = currentId;
        return unit.select(id, SelectMode.Range, context);
      };
      if (targetId !== null) {
        if (range) return selectRange(targetId);
        if (toggleModel) return undefined;
        return toggleModifier
          ? selectedIds
          : unit.select(targetId, SelectMode.Replace, context);
      }
      if (!toggleModel && isSelectAllKey(event)) return unit.selectAll(context);
      // Space is read from `code`: `key` is a plain space character.
      if (event.code !== KeyboardKey.Space || event.altKey || currentId === null) {
        return undefined;
      }
      if (toggleModel && range) return selectRange(currentId);
      return toggleModel || range || toggleModifier
        ? unit.select(currentId, SelectMode.Toggle, context)
        : undefined;
    },
    selectAll({ ids, disabled, selection }) {
      return selection === KeynavSelection.Multiple
        ? ids.filter((id) => !disabled.has(id))
        : selectedIds;
    },
    clear() {
      anchorId = null;
      return [];
    },
    reconcile({ ids, selection }) {
      if (
        selection === KeynavSelection.None ||
        (anchorId !== null && !ids.includes(anchorId))
      ) {
        anchorId = null;
      }
      return pruneSelection(selectedIds, ids, selection);
    },
    differs(ids) {
      return !isSameIds(ids, selectedIds);
    },
    set(ids) {
      if (!isSameIds(ids, selectedIds)) selectedIds = [...ids];
    },
  };
  return unit;
}
