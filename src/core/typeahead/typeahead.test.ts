import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createTypeahead } from './typeahead';
import type { Typeahead, TypeaheadSearch } from './types';

const TIMEOUT_MS = 500;

const FRUIT: Record<string, string> = {
  apple: 'Apple',
  banana: 'Banana',
  blueberry: 'Blueberry',
  cherry: 'Cherry',
};
const IDS = Object.keys(FRUIT);

function keydown(key: string, init: KeyboardEventInit = {}) {
  return new KeyboardEvent('keydown', { key, ...init });
}

function searchFrom(
  currentId: string | null,
  extra: Partial<TypeaheadSearch> = {},
): TypeaheadSearch {
  return {
    ids: IDS,
    disabled: new Set<string>(),
    currentId,
    getItemText: (id) => FRUIT[id] ?? '',
    getElement: () => undefined,
    timeoutMs: TIMEOUT_MS,
    ...extra,
  };
}

let typeahead: Typeahead;

beforeEach(() => {
  vi.useFakeTimers();
  typeahead = createTypeahead();
});

afterEach(() => {
  typeahead.destroy();
  vi.useRealTimers();
});

describe('building the prefix', () => {
  it('moves to the next item that starts with the typed character', () => {
    expect(typeahead.getTargetId(keydown('b'), searchFrom('apple'))).toBe('banana');
  });

  it('matches a longer prefix typed in quick succession', () => {
    expect(typeahead.getTargetId(keydown('b'), searchFrom('apple'))).toBe('banana');
    vi.advanceTimersByTime(TIMEOUT_MS - 1);
    expect(typeahead.getTargetId(keydown('l'), searchFrom('banana'))).toBe('blueberry');
  });

  it('keeps the buffer alive while every gap is shorter than the timeout', () => {
    typeahead.getTargetId(keydown('b'), searchFrom('apple'));
    vi.advanceTimersByTime(400);
    typeahead.getTargetId(keydown('l'), searchFrom('banana'));
    vi.advanceTimersByTime(400);
    expect(typeahead.getTargetId(keydown('u'), searchFrom('blueberry'))).toBe(
      'blueberry',
    );
  });

  it('matches case-insensitively, so Shift+B matches b and the text can be upper case', () => {
    expect(
      typeahead.getTargetId(keydown('B', { shiftKey: true }), searchFrom('apple')),
    ).toBe('banana');
    typeahead.reset();
    expect(
      typeahead.getTargetId(
        keydown('c'),
        searchFrom('apple', { getItemText: (id) => (id === 'cherry' ? 'CHERRY' : '') }),
      ),
    ).toBe('cherry');
  });

  it('keeps matching a prefix with a space once the buffer has text', () => {
    const texts: Record<string, string> = { a: 'Red apple', b: 'Red bean', c: 'Green' };
    const search = (currentId: string | null) =>
      searchFrom(currentId, { ids: ['a', 'b', 'c'], getItemText: (id) => texts[id] });
    typeahead.getTargetId(keydown('r'), search('c'));
    typeahead.getTargetId(keydown('e'), search('a'));
    typeahead.getTargetId(keydown('d'), search('a'));
    typeahead.getTargetId(keydown(' '), search('a'));
    expect(typeahead.getTargetId(keydown('b'), search('a'))).toBe('b');
  });
});

describe('the timeout', () => {
  it('resets the buffer once the timeout has passed, and wraps from the focused item', () => {
    typeahead.getTargetId(keydown('b'), searchFrom('apple'));
    typeahead.getTargetId(keydown('l'), searchFrom('banana'));
    vi.advanceTimersByTime(TIMEOUT_MS + 1);
    expect(typeahead.getTargetId(keydown('b'), searchFrom('blueberry'))).toBe('banana');
  });

  it('resets exactly when the timeout is reached', () => {
    typeahead.getTargetId(keydown('b'), searchFrom('apple'));
    vi.advanceTimersByTime(TIMEOUT_MS);
    expect(typeahead.getTargetId(keydown('l'), searchFrom('banana'))).toBeNull();
  });

  it('uses the timeout it is given, so a longer one keeps the buffer', () => {
    const search = (currentId: string) => searchFrom(currentId, { timeoutMs: 1000 });
    typeahead.getTargetId(keydown('b'), search('apple'));
    vi.advanceTimersByTime(TIMEOUT_MS + 400);
    expect(typeahead.getTargetId(keydown('l'), search('banana'))).toBe('blueberry');
    vi.advanceTimersByTime(1000);
    expect(typeahead.getTargetId(keydown('b'), search('blueberry'))).toBe('banana');
  });

  it('creates no timer until a character is typed', () => {
    expect(vi.getTimerCount()).toBe(0);
    typeahead.getTargetId(keydown('ArrowDown'), searchFrom('apple'));
    expect(vi.getTimerCount()).toBe(0);
  });

  it('keeps one timer, restarted by each character', () => {
    typeahead.getTargetId(keydown('b'), searchFrom('apple'));
    typeahead.getTargetId(keydown('l'), searchFrom('banana'));
    expect(vi.getTimerCount()).toBe(1);
  });

  it('clears the timer when the buffer resets', () => {
    typeahead.getTargetId(keydown('b'), searchFrom('apple'));
    vi.advanceTimersByTime(TIMEOUT_MS);
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('cycling and wrapping', () => {
  it('cycles through the items that start with a repeated character', () => {
    expect(typeahead.getTargetId(keydown('b'), searchFrom('apple'))).toBe('banana');
    expect(typeahead.getTargetId(keydown('b'), searchFrom('banana'))).toBe('blueberry');
    expect(typeahead.getTargetId(keydown('b'), searchFrom('blueberry'))).toBe('banana');
  });

  it('stays on the only item that matches a repeated character', () => {
    typeahead.getTargetId(keydown('c'), searchFrom('apple'));
    expect(typeahead.getTargetId(keydown('c'), searchFrom('cherry'))).toBe('cherry');
  });

  it('starts a longer prefix at the focused item, so it stays when it still matches', () => {
    expect(typeahead.getTargetId(keydown('b'), searchFrom('apple'))).toBe('banana');
    expect(typeahead.getTargetId(keydown('a'), searchFrom('banana'))).toBe('banana');
  });

  it('searches from the start when nothing is focused or the focused id is unknown', () => {
    expect(typeahead.getTargetId(keydown('b'), searchFrom(null))).toBe('banana');
    typeahead.reset();
    expect(typeahead.getTargetId(keydown('b'), searchFrom('missing'))).toBe('banana');
  });

  it('wraps past the end of the list', () => {
    expect(typeahead.getTargetId(keydown('a'), searchFrom('cherry'))).toBe('apple');
  });
});

describe('what is not typeahead', () => {
  it.each([{ ctrlKey: true }, { metaKey: true }, { altKey: true }])(
    'ignores a character typed with %o, and does not add it to the buffer',
    (modifier) => {
      typeahead.getTargetId(keydown('b'), searchFrom('apple'));
      expect(
        typeahead.getTargetId(keydown('l', modifier), searchFrom('banana')),
      ).toBeNull();
      expect(typeahead.getTargetId(keydown('l'), searchFrom('banana'))).toBe(
        'blueberry',
      );
    },
  );

  it('does not treat Space as a character while the buffer is empty', () => {
    expect(typeahead.getTargetId(keydown(' '), searchFrom('apple'))).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });

  it.each(['ArrowDown', 'Enter', 'Tab', 'Escape', 'Shift', 'Dead', 'F2', 'Home', ''])(
    'ignores the key %j',
    (key) => {
      expect(typeahead.getTargetId(keydown(key), searchFrom('apple'))).toBeNull();
    },
  );

  it('does not clear the buffer on a key that is not a character', () => {
    typeahead.getTargetId(keydown('b'), searchFrom('apple'));
    typeahead.getTargetId(keydown('ArrowDown'), searchFrom('banana'));
    expect(typeahead.getTargetId(keydown('l'), searchFrom('banana'))).toBe('blueberry');
  });

  it('accepts a character outside the basic plane as one character', () => {
    const texts: Record<string, string> = { a: 'Plain', b: '😀 smile' };
    expect(
      typeahead.getTargetId(
        keydown('😀'),
        searchFrom('a', { ids: ['a', 'b'], getItemText: (id) => texts[id] }),
      ),
    ).toBe('b');
  });
});

describe('item names', () => {
  const textOf = (text: string) => {
    const element = document.createElement('li');
    element.textContent = text;
    return element;
  };

  it('reads the trimmed text of the element when there is no getItemText', () => {
    expect(
      typeahead.getTargetId(
        keydown('b'),
        searchFrom('apple', {
          getItemText: undefined,
          getElement: (id) => textOf(`  ${FRUIT[id]}\n`),
        }),
      ),
    ).toBe('banana');
  });

  it('prefers getItemText over the element, and reads only what it needs', () => {
    const getElement = vi.fn(() => textOf('Zebra'));
    expect(
      typeahead.getTargetId(keydown('b'), searchFrom('apple', { getElement })),
    ).toBe('banana');
    expect(getElement).not.toHaveBeenCalled();
  });

  it('never matches an id with neither getItemText nor an element', () => {
    expect(
      typeahead.getTargetId(
        keydown('b'),
        searchFrom('apple', { getItemText: undefined }),
      ),
    ).toBeNull();
  });
});

describe('finding a match', () => {
  it('skips disabled items', () => {
    expect(
      typeahead.getTargetId(
        keydown('b'),
        searchFrom('apple', { disabled: new Set(['banana']) }),
      ),
    ).toBe('blueberry');
  });

  it('returns null and moves nothing when no item matches, and keeps the buffer', () => {
    expect(typeahead.getTargetId(keydown('z'), searchFrom('apple'))).toBeNull();
    expect(typeahead.getTargetId(keydown('b'), searchFrom('apple'))).toBeNull();
    vi.advanceTimersByTime(TIMEOUT_MS);
    expect(typeahead.getTargetId(keydown('b'), searchFrom('apple'))).toBe('banana');
  });

  it('returns null when every match is disabled, and for an empty list', () => {
    expect(
      typeahead.getTargetId(
        keydown('b'),
        searchFrom('apple', { disabled: new Set(['banana', 'blueberry']) }),
      ),
    ).toBeNull();
    typeahead.reset();
    expect(
      typeahead.getTargetId(keydown('b'), searchFrom(null, { ids: [] })),
    ).toBeNull();
  });

  it('never matches an item with no text', () => {
    expect(
      typeahead.getTargetId(
        keydown('b'),
        searchFrom('apple', { getItemText: () => '' }),
      ),
    ).toBeNull();
  });

  it('answers the same key event once, so asking twice does not type it twice', () => {
    const event = keydown('b');
    expect(typeahead.getTargetId(event, searchFrom('apple'))).toBe('banana');
    expect(typeahead.getTargetId(event, searchFrom('apple'))).toBe('banana');
    expect(typeahead.getTargetId(keydown('l'), searchFrom('banana'))).toBe('blueberry');
  });
});

describe('reset and destroy', () => {
  it('reset empties the buffer and clears the timer', () => {
    typeahead.getTargetId(keydown('b'), searchFrom('apple'));
    typeahead.reset();
    expect(vi.getTimerCount()).toBe(0);
    expect(typeahead.getTargetId(keydown('l'), searchFrom('banana'))).toBeNull();
  });

  it('destroy clears the timer, and later keys do nothing and make no timer', () => {
    typeahead.getTargetId(keydown('b'), searchFrom('apple'));
    expect(vi.getTimerCount()).toBe(1);
    typeahead.destroy();
    expect(vi.getTimerCount()).toBe(0);
    expect(typeahead.getTargetId(keydown('b'), searchFrom('apple'))).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });
});
