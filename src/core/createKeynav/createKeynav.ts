import { KeynavLayout } from '../enums';
import { getGridAriaIndices, getGridTargetId, getLinearTargetId } from '../layouts';
import { createRegistry } from '../registry';
import { ACTIVE_TAB_INDEX, INACTIVE_TAB_INDEX } from './constants';
import type { CreateKeynavOptions, Keynav, KeynavListener, KeynavState } from './types';
import {
  getTabStopId,
  isFocusableId,
  reconcileFocusedId,
  resolveOptions,
} from './utils';

/**
 * Creates a keyboard navigation controller for one collection.
 *
 * The controller owns the focused id and the roving tab index, and keeps a registry of item
 * elements. It does not read `window` or `document` when it is created, so it is safe to
 * create during server rendering.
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

  const getElement = (id: string) => registry.get(id);

  const notify = () => {
    [...listeners].forEach((listener) => listener());
  };

  /** Sets the focused id and the tab stop; notifies subscribers when the focused id changed. */
  const commitFocusedId = (focusedId: string | null) => {
    const changed = state.focusedId !== focusedId;
    state.focusedId = focusedId;
    state.tabStopId = getTabStopId(focusedId, state.resolved.ids, state.disabled);
    if (changed) notify();
  };

  /** Updates state, then moves DOM focus to the item's element when it is registered. */
  const moveFocus = (id: string) => {
    commitFocusedId(id);
    registry.get(id)?.focus();
  };

  /** The id a key press moves focus to, from the layout that matches the options. */
  const getTargetId = (event: KeyboardEvent): string | null => {
    if (state.destroyed) return null;
    const { ids, layout, wrap, rtl, columns } = state.resolved;
    return layout === KeynavLayout.Grid
      ? getGridTargetId(event, {
          ids,
          disabled: state.disabled,
          currentId: state.tabStopId,
          columns,
          wrap,
          container: state.container,
          getElement,
        })
      : getLinearTargetId(event, {
          ids,
          disabled: state.disabled,
          currentId: state.tabStopId,
          layout,
          wrap,
          rtl,
        });
  };

  const applyOptions = (next: CreateKeynavOptions) => {
    const previousIds = state.resolved.ids;
    state.options = { ...next, ids: [...next.ids] };
    state.resolved = resolveOptions(state.options);
    state.disabled = new Set(state.resolved.disabledIds);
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
      return registry.register(id, element);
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
      const targetId = getTargetId(event);
      if (targetId === null) return false;
      moveFocus(targetId);
      return true;
    },
    getAriaIndices(id) {
      const { ids, layout, columns } = state.resolved;
      if (layout !== KeynavLayout.Grid) return null;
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
    destroy() {
      state.destroyed = true;
      listeners.clear();
      registry.clear();
      state.container = null;
    },
  };
}
