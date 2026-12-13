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
      if (
        selection !== KeynavSelection.Multiple ||
        selectionModel === SelectionModel.Toggle
      ) {
        return undefined;
      }
      if (targetId !== null) {
        if (isToggleModifier(event)) return selectedIds;
        if (!isRangeModifier(event))
          return unit.select(targetId, SelectMode.Replace, context);
        if (anchorId === null || !ids.includes(anchorId)) anchorId = currentId;
        return unit.select(targetId, SelectMode.Range, context);
      }
      if (isSelectAllKey(event)) return unit.selectAll(context);
      // Space is read from `code`: `key` is a plain space character.
      const toggles = isToggleModifier(event) || isRangeModifier(event);
      if (
        event.code === KeyboardKey.Space &&
        !event.altKey &&
        toggles &&
        currentId !== null
      ) {
        return unit.select(currentId, SelectMode.Toggle, context);
      }
      return undefined;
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
