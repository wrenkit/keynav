import {
  findPrefixMatch,
  getMatchPrefix,
  getSearchStart,
  isTypeaheadCharacter,
  readItemText,
} from './utils';
import type { Typeahead, TypeaheadSearch } from './types';

/**
 * Creates the typed-prefix buffer of one collection. It holds no reference to the DOM, and it
 * creates a timer only when a character is typed, so creating one on the server costs nothing.
 */
export function createTypeahead(): Typeahead {
  let buffer = '';
  let timer: ReturnType<typeof setTimeout> | undefined;
  let destroyed = false;
  let lastEvent: KeyboardEvent | undefined;
  let lastResult: string | null = null;

  function reset() {
    clearTimeout(timer);
    timer = undefined;
    buffer = '';
    lastEvent = undefined;
    lastResult = null;
  }

  function getTargetId(event: KeyboardEvent, search: TypeaheadSearch): string | null {
    if (destroyed) return null;
    if (event === lastEvent) return lastResult;
    if (!isTypeaheadCharacter(event, buffer === '')) return null;

    clearTimeout(timer);
    buffer += event.key;
    timer = setTimeout(reset, search.timeoutMs);

    const startIndex = getSearchStart(
      buffer,
      search.ids.indexOf(search.currentId ?? ''),
    );
    lastResult = findPrefixMatch(
      search.ids,
      startIndex,
      getMatchPrefix(buffer),
      search.disabled,
      (id) => readItemText(id, search.getItemText, search.getElement),
    );
    lastEvent = event;
    return lastResult;
  }

  return {
    getTargetId,
    reset,
    destroy() {
      reset();
      destroyed = true;
    },
  };
}
