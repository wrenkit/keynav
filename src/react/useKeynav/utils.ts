import { useEffect, useLayoutEffect } from 'react';
import { createSelection } from '@core/selection';
import { createTypeahead } from '@core/typeahead';
import type { UseKeynavCoreOptions, UseKeynavOptions } from './types';

/**
 * `useLayoutEffect` in the browser and `useEffect` on the server, where layout effects do not
 * run and React 18 warns about them. Chosen once when the module loads; `typeof` never throws,
 * so this reads nothing on the server.
 */
export const useIsomorphicLayoutEffect =
  typeof document === 'undefined' ? useEffect : useLayoutEffect;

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
