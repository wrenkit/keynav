import { describe, expect, it, vi } from 'vitest';
import {
  findPrefixMatch,
  getMatchPrefix,
  getSearchStart,
  isTypeaheadCharacter,
  readItemText,
} from './utils';

function keydown(key: string, init: KeyboardEventInit = {}) {
  return new KeyboardEvent('keydown', { key, ...init });
}

describe('isTypeaheadCharacter', () => {
  it.each(['a', 'Z', '7', '-', 'é', 'ß', '😀'])('accepts %j', (key) => {
    expect(isTypeaheadCharacter(keydown(key), true)).toBe(true);
  });

  it('accepts a character with Shift held', () => {
    expect(isTypeaheadCharacter(keydown('B', { shiftKey: true }), true)).toBe(true);
  });

  it.each([{ ctrlKey: true }, { metaKey: true }, { altKey: true }])(
    'rejects a character with %o held',
    (modifier) => {
      expect(isTypeaheadCharacter(keydown('b', modifier), true)).toBe(false);
    },
  );

  it.each(['ArrowUp', 'Enter', 'Tab', 'Shift', 'Dead', 'Unidentified', 'F2', ''])(
    'rejects the key %j',
    (key) => {
      expect(isTypeaheadCharacter(keydown(key), true)).toBe(false);
    },
  );

  it('rejects Space while the buffer is empty and accepts it once there is text', () => {
    expect(isTypeaheadCharacter(keydown(' '), true)).toBe(false);
    expect(isTypeaheadCharacter(keydown(' '), false)).toBe(true);
  });
});

describe('getMatchPrefix', () => {
  it('is the prefix itself when it is not one repeated character', () => {
    expect(getMatchPrefix('b')).toBe('b');
    expect(getMatchPrefix('bl')).toBe('bl');
    expect(getMatchPrefix('bbl')).toBe('bbl');
  });

  it('is the single character when one character is repeated', () => {
    expect(getMatchPrefix('bb')).toBe('b');
    expect(getMatchPrefix('😀😀😀')).toBe('😀');
  });
});

describe('getSearchStart', () => {
  it('starts after the focused item for one character', () => {
    expect(getSearchStart('b', 2)).toBe(3);
  });

  it('starts after the focused item for a repeated character', () => {
    expect(getSearchStart('bb', 2)).toBe(3);
    expect(getSearchStart('bbbb', 0)).toBe(1);
  });

  it('starts at the focused item for a longer prefix', () => {
    expect(getSearchStart('bl', 2)).toBe(2);
    expect(getSearchStart('bbl', 2)).toBe(2);
  });

  it('starts at the first item when there is no focused item (index -1)', () => {
    expect(getSearchStart('b', -1)).toBe(0);
    expect(getSearchStart('bl', -1)).toBe(0);
  });
});

describe('findPrefixMatch', () => {
  const ids = ['apple', 'banana', 'blueberry', 'cherry'];
  const texts: Record<string, string> = {
    apple: 'Apple',
    banana: 'Banana',
    blueberry: 'Blueberry',
    cherry: 'Cherry',
  };
  const none = new Set<string>();
  const getText = (id: string) => texts[id];

  it('returns the first enabled match from the start index', () => {
    expect(findPrefixMatch(ids, 0, 'b', none, getText)).toBe('banana');
    expect(findPrefixMatch(ids, 2, 'b', none, getText)).toBe('blueberry');
  });

  it('wraps past the end, and the item at the start index is checked first', () => {
    expect(findPrefixMatch(ids, 3, 'b', none, getText)).toBe('banana');
    expect(findPrefixMatch(ids, 3, 'c', none, getText)).toBe('cherry');
  });

  it('accepts a start index past the end of the list', () => {
    expect(findPrefixMatch(ids, 4, 'a', none, getText)).toBe('apple');
  });

  it('matches case-insensitively in both directions', () => {
    expect(findPrefixMatch(ids, 0, 'B', none, getText)).toBe('banana');
    expect(findPrefixMatch(ids, 0, 'b', none, (id) => texts[id].toUpperCase())).toBe(
      'banana',
    );
  });

  it('skips disabled items and returns null when nothing matches', () => {
    expect(findPrefixMatch(ids, 0, 'b', new Set(['banana']), getText)).toBe(
      'blueberry',
    );
    expect(findPrefixMatch(ids, 0, 'z', none, getText)).toBeNull();
    expect(findPrefixMatch([], 0, 'b', none, getText)).toBeNull();
  });

  it('does not match inside a name, only at the start', () => {
    expect(findPrefixMatch(ids, 0, 'an', none, getText)).toBeNull();
  });

  it('reads each name at most once', () => {
    const calls: string[] = [];
    findPrefixMatch(ids, 0, 'z', none, (id) => {
      calls.push(id);
      return texts[id];
    });
    expect(calls).toEqual(ids);
  });
});

describe('readItemText', () => {
  const element = (text: string) => {
    const node = document.createElement('li');
    node.textContent = text;
    return node;
  };

  it('prefers getItemText', () => {
    expect(
      readItemText(
        'a',
        (id) => `name of ${id}`,
        () => element('Element'),
      ),
    ).toBe('name of a');
  });

  it('trims the text of the element when there is no getItemText', () => {
    expect(readItemText('a', undefined, () => element('  Apple \n'))).toBe('Apple');
  });

  it('trims what getItemText returns', () => {
    expect(
      readItemText(
        'a',
        () => '  Pear ',
        () => undefined,
      ),
    ).toBe('Pear');
  });

  it('is empty without getItemText and without an element', () => {
    expect(readItemText('a', undefined, () => undefined)).toBe('');
  });

  it('does not look up the element when getItemText answers', () => {
    const getElement = vi.fn(() => element('Element'));
    readItemText('a', () => 'Name', getElement);
    expect(getElement).not.toHaveBeenCalled();
  });
});
