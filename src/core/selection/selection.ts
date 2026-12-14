import { KeynavSelection, SelectMode } from '../enums';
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

  return {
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
}
