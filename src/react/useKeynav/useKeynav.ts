import { useCallback, useReducer, useRef, useState, useSyncExternalStore } from 'react';
import { createKeynav } from '@core/createKeynav';
import type { KeynavUnregister } from '@core/registry';
import { KeynavLayout, KeynavSelection } from '@core/enums';
import { getClickSelectMode } from '@core/selection';
import type {
  KeynavContainerProps,
  KeynavItemProps,
  UseKeynavOptions,
  UseKeynavResult,
} from './types';
import {
  areCoreOptionsEqual,
  getInitialFocusedId,
  isFocusControlled,
  toCoreOptions,
  toOptionsPatch,
  useIsomorphicLayoutEffect,
} from './utils';

/**
 * Keyboard navigation for one collection: roving tab index, arrow keys, Home, End, and the grid
 * keys, following the WAI-ARIA Authoring Practices. A thin wrapper over one core controller
 * (`createKeynav` from `@wrenkit/keynav/core`) per component; every key decision is the core's.
 *
 * - The controller is created once. Later option changes are passed to it after render, and the
 *   hook renders again when they change the data (callbacks alone do not), so `tabIndex` and the
 *   ARIA indices stay current.
 * - State is read through `useSyncExternalStore`, with the same snapshot on the server.
 * - Uncontrolled focus starts at `defaultFocusedId`. Controlled focus follows `focusedId`: a key
 *   press asks for a move through `onFocusedIdChange`, and DOM focus moves once the parent passes
 *   the new id back. A new `focusedId` from the parent moves DOM focus to that item.
 * - Typeahead is on by default: the hook passes `createTypeahead` from
 *   `@wrenkit/keynav/typeahead` as the `typeaheadHandler` unless you pass your own, and
 *   `typeahead: false` turns it off. The plain core controller has no typeahead until you pass the
 *   handler.
 * - With controlled focus, the selection keys (see `handleSelectionKey`) apply on the key press,
 *   before the parent decides where focus goes.
 * - Selection is the core's (`selectedIds`, `defaultSelectedIds`, `select`, `selectAll`,
 *   `clearSelection`). With `selection` set, `getItemProps` adds `aria-selected`; the hook does
 *   not set roles, so use roles that support it (`option` in a `listbox`, for example).
 * - Nothing reads `window` or `document` during render, so it renders on the server. The hook
 *   does not render DOM and does not set roles; you own the markup.
 *
 * @example
 * ```tsx
 * const nav = useKeynav({ ids, layout: KeynavLayout.Vertical });
 * return (
 *   <ul {...nav.containerProps} role='listbox' aria-label={label}>
 *     {items.map((item) => (
 *       <li key={item.id} role='option' {...nav.getItemProps(item.id)}>{item.name}</li>
 *     ))}
 *   </ul>
 * );
 * ```
 */
export function useKeynav(options: UseKeynavOptions): UseKeynavResult {
  const [keynav] = useState(() => {
    const controller = createKeynav(toCoreOptions(options));
    const initialFocusedId = getInitialFocusedId(options);
    // Nothing is registered yet, so this sets state without moving DOM focus.
    if (initialFocusedId !== null) controller.setFocusedId(initialFocusedId);
    return controller;
  });
  const latestOptions = useRef(options);
  const appliedOptions = useRef(toCoreOptions(options));
  const mounted = useRef(false);
  const itemRefs = useRef(new Map<string, KeynavItemProps['ref']>());
  const [, rerender] = useReducer((count: number) => count + 1, 0);

  useIsomorphicLayoutEffect(() => {
    latestOptions.current = options;
    const next = toCoreOptions(options);
    const changed = !areCoreOptionsEqual(appliedOptions.current, next);
    keynav.setOptions(toOptionsPatch(appliedOptions.current, next));
    appliedOptions.current = next;
    const ids = new Set(next.ids);
    [...itemRefs.current.keys()].forEach((id) => {
      if (!ids.has(id)) itemRefs.current.delete(id);
    });
    // Inferred grid columns need the boxes, which exist only after the first commit.
    const measureAfterMount = !mounted.current && next.layout === KeynavLayout.Grid;
    mounted.current = true;
    if (changed || measureAfterMount) rerender();
  });

  const focusedIdOption = options.focusedId;
  useIsomorphicLayoutEffect(() => {
    if (focusedIdOption === undefined || keynav.focusedId === focusedIdOption) return;
    keynav.setFocusedId(focusedIdOption);
  }, [keynav, focusedIdOption]);

  useIsomorphicLayoutEffect(() => {
    // The controller also notifies for selection changes, which are not focus moves.
    let reportedId = keynav.focusedId;
    return keynav.subscribe(() => {
      if (keynav.focusedId === reportedId) return;
      reportedId = keynav.focusedId;
      const { focusedId, onFocusedIdChange } = latestOptions.current;
      if (keynav.focusedId !== focusedId) onFocusedIdChange?.(keynav.focusedId);
    });
  }, [keynav]);

  const subscribe = useCallback(
    (onStoreChange: () => void) => keynav.subscribe(onStoreChange),
    [keynav],
  );
  const getSnapshot = useCallback(() => keynav.focusedId, [keynav]);
  const focusedId = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const getSelectedIds = useCallback(() => keynav.selectedIds, [keynav]);
  const selectedIds = useSyncExternalStore(subscribe, getSelectedIds, getSelectedIds);
  const selectedSet = new Set(selectedIds);
  const showSelected =
    options.selection !== undefined && options.selection !== KeynavSelection.None;

  const setFocusedId = useCallback(
    (id: string | null) => {
      const current = latestOptions.current;
      if (!isFocusControlled(current)) {
        keynav.setFocusedId(id);
        return;
      }
      if (id !== keynav.focusedId) current.onFocusedIdChange?.(id);
    },
    [keynav],
  );

  /** Selects first: with selection following focus in single mode, focus then re-applies it. */
  const getOnClick = (id: string): KeynavItemProps['onClick'] =>
    showSelected
      ? (event) => {
          keynav.select(id, getClickSelectMode(event));
          setFocusedId(id);
        }
      : undefined;

  const onKeyDown = useCallback<KeynavContainerProps['onKeyDown']>(
    (event) => {
      const current = latestOptions.current;
      if (!isFocusControlled(current)) {
        if (keynav.handleKeyDown(event.nativeEvent)) event.preventDefault();
        return;
      }
      if (keynav.handleSelectionKey(event.nativeEvent)) {
        event.preventDefault();
        return;
      }
      const targetId = keynav.getTargetId(event.nativeEvent);
      if (targetId === null) return;
      keynav.handleSelectionKey(event.nativeEvent, targetId);
      event.preventDefault();
      if (targetId !== keynav.focusedId) current.onFocusedIdChange?.(targetId);
    },
    [keynav],
  );

  const containerRef = useCallback<KeynavContainerProps['ref']>(
    (element) => keynav.setContainer(element),
    [keynav],
  );

  const getItemRef = (id: string): KeynavItemProps['ref'] => {
    const cached = itemRefs.current.get(id);
    if (cached) return cached;
    let unregister: KeynavUnregister | undefined;
    const ref: KeynavItemProps['ref'] = (element) => {
      unregister?.();
      unregister = element ? keynav.register(id, element) : undefined;
    };
    itemRefs.current.set(id, ref);
    return ref;
  };

  return {
    containerProps: { ref: containerRef, onKeyDown },
    getItemProps: (id) => ({
      ref: getItemRef(id),
      tabIndex: keynav.getTabIndex(id),
      'data-focused': focusedId === id ? '' : undefined,
      'aria-selected': showSelected ? selectedSet.has(id) : undefined,
      onClick: getOnClick(id),
      ...keynav.getAriaIndices(id),
    }),
    focusedId,
    setFocusedId,
    selectedIds,
    select: keynav.select,
    selectAll: keynav.selectAll,
    clearSelection: keynav.clearSelection,
  };
}
