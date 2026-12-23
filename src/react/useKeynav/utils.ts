import { useRef, useSyncExternalStore } from 'react';
import { createSelection } from '@core/selection';
import { createTypeahead } from '@core/typeahead';
import type { UseKeynavCoreOptions, UseKeynavOptions } from './types';

/** The snapshot never changes, so the store never notifies. */
const readSnapshot = () => 0;

/** Whether an effect must run again: always without deps, else when a dep changed. */
function depsChanged(
  previous: readonly unknown[] | undefined,
  next: readonly unknown[] | undefined,
): boolean {
  if (previous === undefined || next === undefined) return true;
  return (
    previous.length !== next.length ||
    previous.some((dep, index) => !Object.is(dep, next[index]))
  );
}

/**
 * Runs `effect` in the browser where `useLayoutEffect` runs: after the commit, once the refs
 * are attached, and before paint. React subscribes to an external store right after the layout
 * effects, so the subscription is the effect: it runs again when the deps change, because the
 * subscribe function then gets a new identity and React subscribes again, and its cleanup runs
 * before the next run and on unmount.
 *
 * Nothing is subscribed on the server, and `useLayoutEffect` is never called, so React 18 does
 * not warn about it, even when a server render has a jsdom or happy-dom `document`. Every
 * render calls the same hooks, so the hook order is the same on the server, during hydration
 * and on the client.
 */
export function useIsomorphicLayoutEffect(
  effect: () => void | (() => void),
  deps?: readonly unknown[],
): void {
  const ref = useRef<{
    deps: readonly unknown[] | undefined;
    subscribe: (() => () => void) | null;
  }>({ deps: undefined, subscribe: null });
  const slot = ref.current;
  let { subscribe } = slot;
  if (subscribe === null || depsChanged(slot.deps, deps)) {
    subscribe = () => {
      slot.deps = deps;
      slot.subscribe = subscribe;
      const cleanup = effect();
      return () => {
        if (typeof cleanup === 'function') cleanup();
      };
    };
  }
  useSyncExternalStore(subscribe, readSnapshot, readSnapshot);
}

/** Whether the parent owns the focused id: `focusedId` is passed, even as `null`. */
export function isFocusControlled(options: UseKeynavOptions): boolean {
  return options.focusedId !== undefined;
}

/** The focused id for the first render: `focusedId` when controlled, else `defaultFocusedId`. */
export function getInitialFocusedId(options: UseKeynavOptions): string | null {
  return isFocusControlled(options)
    ? (options.focusedId ?? null)
    : (options.defaultFocusedId ?? null);
}

/**
 * The options for the core controller, without the focus options the hook owns, and with
 * `createTypeahead` as the `typeaheadHandler` and `createSelection` as the `selectionHandler`
 * unless they are passed. The React root carries the typeahead and selection code so both work
 * by default; `typeahead: false` turns typeahead off, and selection stays off until `selection`
 * is set.
 */
export function toCoreOptions(options: UseKeynavOptions): UseKeynavCoreOptions {
  const {
    focusedId: _focusedId,
    defaultFocusedId: _defaultFocusedId,
    onFocusedIdChange: _onFocusedIdChange,
    ...core
  } = options;
  return {
    ...core,
    typeaheadHandler: core.typeaheadHandler ?? createTypeahead,
    selectionHandler: core.selectionHandler ?? createSelection,
  };
}

function isSameOptionValue(previous: unknown, next: unknown): boolean {
  if (typeof previous === 'function' && typeof next === 'function') return true;
  if (Array.isArray(previous) && Array.isArray(next)) {
    return (
      previous.length === next.length &&
      previous.every((value, index) => Object.is(value, next[index]))
    );
  }
  if (
    previous !== null &&
    next !== null &&
    typeof previous === 'object' &&
    typeof next === 'object'
  ) {
    const previousRecord: Record<string, unknown> = { ...previous };
    const nextRecord: Record<string, unknown> = { ...next };
    const keys = new Set([...Object.keys(previousRecord), ...Object.keys(nextRecord)]);
    return [...keys].every((key) => Object.is(previousRecord[key], nextRecord[key]));
  }
  return Object.is(previous, next);
}

/**
 * Whether two option sets would give the controller the same data. Arrays such as `ids` are
 * compared by content and plain objects such as `typeahead` shallowly, because callers usually
 * build them fresh on every render. Two functions always count as equal, so an inline callback
 * does not count as a change; the controller still receives the latest one.
 */
export function areCoreOptionsEqual(
  previous: UseKeynavCoreOptions,
  next: UseKeynavCoreOptions,
): boolean {
  const previousRecord: Record<string, unknown> = { ...previous };
  const nextRecord: Record<string, unknown> = { ...next };
  const keys = new Set([...Object.keys(previousRecord), ...Object.keys(nextRecord)]);
  return [...keys].every((key) =>
    isSameOptionValue(previousRecord[key], nextRecord[key]),
  );
}

/**
 * The `setOptions` patch that turns `previous` into `next`. The controller keeps options a
 * patch leaves out, so an option that is no longer passed is sent as `undefined` to reset it.
 */
export function toOptionsPatch(
  previous: UseKeynavCoreOptions,
  next: UseKeynavCoreOptions,
): UseKeynavCoreOptions {
  const removed = Object.fromEntries(
    Object.keys(previous)
      .filter((key) => !(key in next))
      .map((key) => [key, undefined]),
  );
  return { ...removed, ...next };
}
