import { isActivationKey, isMenuKey, isRenameKey } from '@keys/actionKeys';
import { isEditingKey } from '../editing';
import { KeynavLayout, SelectMode } from '../enums';
import { getGridAriaIndices, getGridTargetId, getLinearTargetId } from '../layouts';
import { createMeasure } from '../measure';
import { createRegistry } from '../registry';
import type { Selection, SelectionContext } from '../selection';
import type { Typeahead } from '../typeahead';
import { ACTIVE_TAB_INDEX, INACTIVE_TAB_INDEX, NO_SELECTED_IDS } from './constants';
import type { CreateKeynavOptions, Keynav, KeynavListener, KeynavState } from './types';
import {
  getEffectiveLayout,
  getTabStopId,
  isFocusableId,
  needsGeometry,
  reconcileFocusedId,
  resolveOptions,
} from './utils';

/**
 * Creates a keyboard navigation controller for one collection.
 *
 * The controller owns the focused id and the roving tab index, and keeps a registry of item
 * elements. It does not read `window`, `document` or `ResizeObserver` when it is created, so it is
 * safe to create during server rendering.
 *
 * Layouts that need item boxes (a grid that infers its columns, and the spatial layout) get them
 * from a cache. Boxes are measured on the first key press that needs them, never during creation
 * or on the server. When `ResizeObserver` exists, it watches the container set with
 * `setContainer` and the cache is dropped when the container resizes, when an item registers or
 * unregisters and when the ids or options change. When it does not exist (old browsers, jsdom),
 * the boxes are measured again on every key press. Until the elements have a layout, for example
 * on first paint, there are no boxes to read; see `Measure.hasGeometry`. The spatial layout
 * needs the `spatialHandler` option (`getSpatialTargetId` from `@wrenkit/keynav/spatial`); it falls
 * back to a vertical list (or a grid when `columns` is set) until it has boxes, and for good
 * without the handler. Typeahead needs the `typeaheadHandler` option (`createTypeahead` from
 * `@wrenkit/keynav/typeahead`); without it no key is a typeahead key, and with it the typed
 * prefix and its timer are made when the first character is typed, never during creation.
 *
 * @example
 * ```ts
 * const keynav = createKeynav({ ids, layout: KeynavLayout.Vertical });
 * keynav.setContainer(list);
 * const stop = keynav.register(id, element);
 * list.addEventListener('keydown', (event) => {
 *   if (keynav.handleKeyDown(event)) event.preventDefault();
 * });
 * ```
 */
export function createKeynav(options: CreateKeynavOptions): Keynav {
  const registry = createRegistry();
  const listeners = new Set<KeynavListener>();
  const initialOptions = { ...options, ids: [...options.ids] };
  const resolved = resolveOptions(initialOptions);
  const disabled = new Set(resolved.disabledIds);
  const state: KeynavState = {
    options: initialOptions,
    resolved,
    disabled,
    focusedId: null,
    tabStopId: getTabStopId(null, resolved.ids, disabled),
    container: null,
    destroyed: false,
  };

  const measure = createMeasure({
    getElement: (id) => registry.get(id),
    getIds: () => state.resolved.ids,
    needsGeometry: () => needsGeometry(state.resolved),
  });

  const getElement = measure.getElement;
  /** The buffer of the current `typeaheadHandler`, made when the first character is typed. */
  let typeahead: Typeahead | undefined;

  const notify = () => {
    [...listeners].forEach((listener) => listener());
  };

  const getSelectionContext = (): SelectionContext => ({
    ids: state.resolved.ids,
    disabled: state.disabled,
    selection: state.resolved.selection,
  });

  /**
   * Makes the selection state with the current `selectionHandler`, from `initialIds` fitted to
   * the collection; there is none without a handler. Never calls `onSelectedIdsChange`.
   */
  const makeSelectionState = (initialIds: readonly string[]) => {
    const created = state.resolved.selectionHandler?.(initialIds);
    created?.set(created.reconcile(getSelectionContext()));
    return created;
  };

  let selectionState: Selection | undefined = makeSelectionState(
    resolved.selectedIds ?? resolved.defaultSelectedIds ?? [],
  );

  const getSelectedIds = () => selectionState?.selectedIds ?? NO_SELECTED_IDS;

  /**
   * Commits proposed selected ids and calls `onSelectedIdsChange` when they differ from the
   * current ones. A controlled selection (`selectedIds`) is not committed: the parent does it
   * by passing the ids back.
   */
  const applySelection = (next: readonly string[]) => {
    if (!selectionState?.differs(next)) return;
    if (state.resolved.selectedIds === undefined) {
      selectionState.set(next);
      notify();
    }
    state.resolved.onSelectedIdsChange?.(next);
  };

  const select = (id: string, mode: SelectMode) => {
    if (selectionState)
      applySelection(selectionState.select(id, mode, getSelectionContext()));
  };

  /** Sets the focused id and the tab stop; notifies subscribers when the focused id changed. */
  const commitFocusedId = (focusedId: string | null) => {
    const changed = state.focusedId !== focusedId;
    state.focusedId = focusedId;
    state.tabStopId = getTabStopId(focusedId, state.resolved.ids, state.disabled);
    if (changed) notify();
  };

  /**
   * Applies the selection a key press asks for, and returns whether it was a selection key.
   * `targetId` is the item focus moves to, or `null` for a key that does not move focus.
   */
  const selectByKey = (event: KeyboardEvent, targetId: string | null) => {
    const next = isEditingKey(event)
      ? undefined
      : selectionState?.handleKey(event, targetId, {
          ...getSelectionContext(),
          selectionModel: state.resolved.selectionModel,
          currentId: state.tabStopId,
        });
    if (next) applySelection(next);
    return next !== undefined;
  };

  /**
   * Updates state, then moves DOM focus to the item's element when it is registered. A key press
   * (`event`) lets the selection keys decide the selection; otherwise, or when they do not apply,
   * selection follows focus when it is on.
   */
  const moveFocus = (id: string, event?: KeyboardEvent) => {
    const selectedByKey = event !== undefined && selectByKey(event, id);
    commitFocusedId(id);
    if (!selectedByKey && state.resolved.selectionFollowsFocus) {
      select(id, SelectMode.Replace);
    }
    registry.get(id)?.focus();
  };

  /**
   * Calls the callback an item key asks for with the item in the tab order, which is never a
   * disabled item, and returns whether it did. A key whose callback is not set is not handled.
   */
  const handleActionKey = (event: KeyboardEvent) => {
    const { onActivate, onRename, onMenu } = state.resolved;
    const callback = isActivationKey(event)
      ? onActivate
      : isRenameKey(event)
        ? onRename
        : isMenuKey(event)
          ? onMenu
          : undefined;
    if (
      state.destroyed ||
      isEditingKey(event) ||
      !callback ||
      state.tabStopId === null
    ) {
      return false;
    }
    callback(state.tabStopId);
    return true;
  };

  /** The id a navigation key moves focus to, from the layout that matches the options. */
  const getLayoutTargetId = (event: KeyboardEvent): string | null => {
    const { ids, wrap, rtl, columns, rowTolerance, spatialHandler } = state.resolved;
    const layout = getEffectiveLayout(state.resolved, measure.hasGeometry);
    const navigation = {
      ids,
      disabled: state.disabled,
      currentId: state.tabStopId,
      wrap,
    };
    switch (layout) {
      case KeynavLayout.Grid:
        return getGridTargetId(event, {
          ...navigation,
          columns,
          container: measure.getContainer(),
          getElement,
        });
      case KeynavLayout.Spatial:
        return (
          spatialHandler?.(event, { ...navigation, rtl, rowTolerance, getElement }) ??
          null
        );
      default:
        return getLinearTargetId(event, { ...navigation, layout, rtl });
    }
  };

  /** The id a typed character moves focus to; it adds the character to the typed prefix. */
  const getTypeaheadTargetId = (event: KeyboardEvent): string | null => {
    const { ids, getItemText, typeahead: settings, typeaheadHandler } = state.resolved;
    if (!settings.enabled || !typeaheadHandler) return null;
    typeahead ??= typeaheadHandler();
    return typeahead.getTargetId(event, {
      ids,
      disabled: state.disabled,
      currentId: state.tabStopId,
      getItemText,
      getElement: registry.get,
      timeoutMs: settings.timeoutMs,
    });
  };

  /**
   * The id a key press moves focus to: the layout's target, or else the typeahead match.
   * Typeahead keeps its prefix here (not in `handleKeyDown`) so a caller that only asks, like the
   * controlled React hook, still types; the same event object is only counted once.
   */
  const getTargetId = (event: KeyboardEvent): string | null => {
    if (state.destroyed || isEditingKey(event)) return null;
    measure.startFrame();
    return getLayoutTargetId(event) ?? getTypeaheadTargetId(event);
  };

  const applyOptions = (next: CreateKeynavOptions) => {
    const {
      ids: previousIds,
      typeaheadHandler: previousHandler,
      selectionHandler: previousSelectionHandler,
    } = state.resolved;
    const previousSelectedIds = getSelectedIds();
    state.options = { ...next, ids: [...next.ids] };
    state.resolved = resolveOptions(state.options);
    state.disabled = new Set(state.resolved.disabledIds);
    if (previousHandler !== state.resolved.typeaheadHandler) {
      typeahead?.destroy();
      typeahead = undefined;
    }
    measure.invalidate();
    measure.sync();
    if (previousSelectionHandler !== state.resolved.selectionHandler) {
      selectionState = makeSelectionState(previousSelectedIds);
    }
    if (state.resolved.selectedIds) selectionState?.set(state.resolved.selectedIds);
    if (getSelectedIds() !== previousSelectedIds) notify();
    if (selectionState) applySelection(selectionState.reconcile(getSelectionContext()));
    commitFocusedId(
      reconcileFocusedId(
        state.focusedId,
        previousIds,
        state.resolved.ids,
        state.disabled,
      ),
    );
  };

  return {
    register(id, element) {
      if (state.destroyed) return () => {};
      const unregister = registry.register(id, element);
      measure.invalidate();
      return () => {
        unregister();
        measure.invalidate();
      };
    },
    setIds(ids) {
      if (state.destroyed) return;
      applyOptions({ ...state.options, ids });
    },
    setOptions(patch) {
      if (state.destroyed) return;
      applyOptions({
        ...state.options,
        ...patch,
        ids: patch.ids ?? state.options.ids,
      });
    },
    setContainer(element) {
      if (state.destroyed) return;
      state.container = element;
      measure.setContainer(element);
    },
    subscribe(listener) {
      if (state.destroyed) return () => {};
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getTargetId,
    handleKeyDown(event) {
      if (handleActionKey(event)) return true;
      if (!state.destroyed && selectByKey(event, null)) return true;
      const targetId = getTargetId(event);
      if (targetId === null) return false;
      moveFocus(targetId, event);
      return true;
    },
    handleActionKey,
    handleSelectionKey(event, targetId = null) {
      return !state.destroyed && selectByKey(event, targetId);
    },
    getAriaIndices(id) {
      const { ids, layout, columns } = state.resolved;
      if (layout !== KeynavLayout.Grid) return null;
      measure.startFrame();
      return getGridAriaIndices(id, { ids, columns, getElement });
    },
    getTabIndex(id) {
      return id === state.tabStopId ? ACTIVE_TAB_INDEX : INACTIVE_TAB_INDEX;
    },
    get focusedId() {
      return state.focusedId;
    },
    setFocusedId(id) {
      if (state.destroyed) return;
      if (id === null) {
        commitFocusedId(null);
        return;
      }
      if (!isFocusableId(id, state.resolved.ids, state.disabled)) return;
      moveFocus(id);
    },
    get selectedIds() {
      return getSelectedIds();
    },
    select(id, mode = SelectMode.Replace) {
      if (!state.destroyed) select(id, mode);
    },
    selectAll() {
      if (!state.destroyed && selectionState) {
        applySelection(selectionState.selectAll(getSelectionContext()));
      }
    },
    clearSelection() {
      if (!state.destroyed && selectionState) applySelection(selectionState.clear());
    },
    destroy() {
      state.destroyed = true;
      listeners.clear();
      registry.clear();
      state.container = null;
      typeahead?.destroy();
      measure.destroy();
    },
  };
}
