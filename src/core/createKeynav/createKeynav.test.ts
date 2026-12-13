import { afterEach, describe, expect, it, vi } from 'vitest';
import { KeyboardKey } from '@keys/KeyboardKey';
import { createKeynav } from './createKeynav';
import type { Keynav } from './types';

const IDS = ['a', 'b', 'c'];

function renderItems(ids: readonly string[]): Record<string, HTMLButtonElement> {
  return Object.fromEntries(
    ids.map((id) => {
      const element = document.createElement('button');
      document.body.append(element);
      return [id, element];
    }),
  );
}

function tabIndexes(keynav: Keynav, ids: readonly string[]) {
  return ids.map((id) => keynav.getTabIndex(id));
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('roving tab index', () => {
  it('gives the first item 0 and the others -1 when nothing is focused', () => {
    const keynav = createKeynav({ ids: IDS });
    expect(keynav.focusedId).toBeNull();
    expect(tabIndexes(keynav, IDS)).toEqual([0, -1, -1]);
  });

  it('skips a disabled first item', () => {
    const keynav = createKeynav({ ids: IDS, disabledIds: ['a'] });
    expect(tabIndexes(keynav, IDS)).toEqual([-1, 0, -1]);
  });

  it('gives 0 to the focused item only', () => {
    const keynav = createKeynav({ ids: IDS });
    keynav.setFocusedId('c');
    expect(tabIndexes(keynav, IDS)).toEqual([-1, -1, 0]);
  });

  it('gives -1 to ids that are not in the list', () => {
    const keynav = createKeynav({ ids: IDS });
    expect(keynav.getTabIndex('x')).toBe(-1);
  });

  it('gives every item -1 when all are disabled or the list is empty', () => {
    expect(tabIndexes(createKeynav({ ids: IDS, disabledIds: IDS }), IDS)).toEqual([
      -1, -1, -1,
    ]);
    expect(createKeynav({ ids: [] }).getTabIndex('a')).toBe(-1);
  });

  it('follows disabledIds changes from setOptions', () => {
    const keynav = createKeynav({ ids: IDS });
    keynav.setOptions({ disabledIds: ['a', 'b'] });
    expect(tabIndexes(keynav, IDS)).toEqual([-1, -1, 0]);
  });
});

describe('setFocusedId', () => {
  it('updates state, notifies subscribers once and moves DOM focus', () => {
    const keynav = createKeynav({ ids: IDS });
    const elements = renderItems(IDS);
    IDS.forEach((id) => keynav.register(id, elements[id]));
    const listener = vi.fn();
    keynav.subscribe(listener);

    keynav.setFocusedId('c');

    expect(keynav.focusedId).toBe('c');
    expect(listener).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(elements.c);
  });

  it('updates state before calling focus', () => {
    const keynav = createKeynav({ ids: IDS });
    const element = document.createElement('button');
    let focusedIdDuringFocus: string | null = null;
    element.focus = () => {
      focusedIdDuringFocus = keynav.focusedId;
    };
    keynav.register('b', element);
    keynav.setFocusedId('b');
    expect(focusedIdDuringFocus).toBe('b');
  });

  it('does not notify again when the id did not change', () => {
    const keynav = createKeynav({ ids: IDS });
    const listener = vi.fn();
    keynav.subscribe(listener);
    keynav.setFocusedId('b');
    keynav.setFocusedId('b');
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('ignores disabled and unknown ids', () => {
    const keynav = createKeynav({ ids: IDS, disabledIds: ['b'] });
    const elements = renderItems(IDS);
    const focus = vi.spyOn(elements.b, 'focus');
    keynav.register('b', elements.b);
    const listener = vi.fn();
    keynav.subscribe(listener);

    keynav.setFocusedId('b');
    keynav.setFocusedId('x');

    expect(keynav.focusedId).toBeNull();
    expect(listener).not.toHaveBeenCalled();
    expect(focus).not.toHaveBeenCalled();
  });

  it('clears focus state with null and notifies once', () => {
    const keynav = createKeynav({ ids: IDS });
    keynav.setFocusedId('b');
    const listener = vi.fn();
    keynav.subscribe(listener);
    keynav.setFocusedId(null);
    keynav.setFocusedId(null);
    expect(keynav.focusedId).toBeNull();
    expect(listener).toHaveBeenCalledTimes(1);
    expect(tabIndexes(keynav, IDS)).toEqual([0, -1, -1]);
  });

  it('updates state for an id without a registered element', () => {
    const keynav = createKeynav({ ids: IDS });
    expect(() => keynav.setFocusedId('a')).not.toThrow();
    expect(keynav.focusedId).toBe('a');
  });
});

describe('register', () => {
  it('keeps one entry when the same id and element register twice', () => {
    const keynav = createKeynav({ ids: IDS });
    const element = document.createElement('button');
    const focus = vi.spyOn(element, 'focus');
    keynav.register('a', element);
    keynav.register('a', element);
    keynav.setFocusedId('a');
    expect(focus).toHaveBeenCalledTimes(1);
  });

  it('keeps the focused id through register, unregister, register (Strict Mode)', () => {
    const keynav = createKeynav({ ids: IDS });
    const elements = renderItems(IDS);
    keynav.register('b', elements.b);
    keynav.setFocusedId('b');
    const listener = vi.fn();
    keynav.subscribe(listener);

    const unregister = keynav.register('b', elements.b);
    unregister();
    keynav.register('b', elements.b);

    expect(keynav.focusedId).toBe('b');
    expect(keynav.getTabIndex('b')).toBe(0);
    expect(listener).not.toHaveBeenCalled();
    keynav.setFocusedId('a');
    keynav.setFocusedId('b');
    expect(document.activeElement).toBe(elements.b);
  });

  it('moves focus to the newer element after a stale unregister', () => {
    const keynav = createKeynav({ ids: IDS });
    const [first, second] = [
      document.createElement('button'),
      document.createElement('button'),
    ];
    const focusSecond = vi.spyOn(second, 'focus');
    const unregisterFirst = keynav.register('a', first);
    keynav.register('a', second);
    unregisterFirst();
    keynav.setFocusedId('a');
    expect(focusSecond).toHaveBeenCalledTimes(1);
  });
});

describe('subscribe', () => {
  it('calls every listener once per change and stops after unsubscribe', () => {
    const keynav = createKeynav({ ids: IDS });
    const first = vi.fn();
    const second = vi.fn();
    const unsubscribeFirst = keynav.subscribe(first);
    keynav.subscribe(second);

    keynav.setFocusedId('a');
    unsubscribeFirst();
    keynav.setFocusedId('b');

    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(2);
  });

  it('adds the same listener only once', () => {
    const keynav = createKeynav({ ids: IDS });
    const listener = vi.fn();
    keynav.subscribe(listener);
    keynav.subscribe(listener);
    keynav.setFocusedId('a');
    expect(listener).toHaveBeenCalledTimes(1);
  });
});

describe('setIds', () => {
  it('moves focus state to the nearest enabled item without calling focus', () => {
    const keynav = createKeynav({ ids: IDS });
    const elements = renderItems(IDS);
    IDS.forEach((id) => keynav.register(id, elements[id]));
    keynav.setFocusedId('b');
    const focusC = vi.spyOn(elements.c, 'focus');
    const listener = vi.fn();
    keynav.subscribe(listener);

    keynav.setIds(['a', 'c']);

    expect(keynav.focusedId).toBe('c');
    expect(keynav.getTabIndex('c')).toBe(0);
    expect(focusC).not.toHaveBeenCalled();
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('moves to the previous item when the focused last item is removed', () => {
    const keynav = createKeynav({ ids: IDS });
    keynav.setFocusedId('c');
    keynav.setIds(['a', 'b']);
    expect(keynav.focusedId).toBe('b');
  });

  it('skips disabled neighbors when it moves focus state', () => {
    const keynav = createKeynav({ ids: ['a', 'b', 'c', 'd'], disabledIds: ['c', 'd'] });
    keynav.setFocusedId('b');
    keynav.setIds(['a', 'c', 'd']);
    expect(keynav.focusedId).toBe('a');
  });

  it('keeps the focused id and does not notify when it is still present', () => {
    const keynav = createKeynav({ ids: IDS });
    keynav.setFocusedId('b');
    const listener = vi.fn();
    keynav.subscribe(listener);
    keynav.setIds(['b', 'c', 'd']);
    expect(keynav.focusedId).toBe('b');
    expect(listener).not.toHaveBeenCalled();
  });

  it('clears focus state for an empty list', () => {
    const keynav = createKeynav({ ids: IDS });
    keynav.setFocusedId('a');
    keynav.setIds([]);
    expect(keynav.focusedId).toBeNull();
    expect(keynav.getTabIndex('a')).toBe(-1);
  });

  it('clears focus state when every remaining item is disabled', () => {
    const keynav = createKeynav({ ids: IDS, disabledIds: ['b', 'c'] });
    keynav.setFocusedId('a');
    keynav.setIds(['b', 'c']);
    expect(keynav.focusedId).toBeNull();
    expect(tabIndexes(keynav, ['b', 'c'])).toEqual([-1, -1]);
  });

  it('moves the tab stop to the first enabled new item when nothing is focused', () => {
    const keynav = createKeynav({ ids: IDS });
    keynav.setIds(['x', 'y']);
    expect(tabIndexes(keynav, ['x', 'y', 'a'])).toEqual([0, -1, -1]);
  });

  it('does not keep a reference to the caller array', () => {
    const ids = ['a', 'b'];
    const keynav = createKeynav({ ids });
    ids.unshift('z');
    expect(keynav.getTabIndex('a')).toBe(0);
    keynav.setFocusedId('a');
    keynav.setIds(['b']);
    expect(keynav.focusedId).toBe('b');
  });
});

describe('setOptions', () => {
  it('moves focus state away from an item that becomes disabled', () => {
    const keynav = createKeynav({ ids: IDS });
    keynav.setFocusedId('b');
    keynav.setOptions({ disabledIds: ['b'] });
    expect(keynav.focusedId).toBe('c');
  });

  it('keeps the ids when the patch has none', () => {
    const keynav = createKeynav({ ids: IDS });
    keynav.setOptions({ wrap: true, ids: undefined });
    expect(tabIndexes(keynav, IDS)).toEqual([0, -1, -1]);
  });

  it('replaces the ids when the patch has them', () => {
    const keynav = createKeynav({ ids: IDS });
    keynav.setFocusedId('a');
    keynav.setOptions({ ids: ['b', 'c'] });
    expect(keynav.focusedId).toBe('b');
  });
});

describe('handleKeyDown', () => {
  it('returns false for every key until layouts add handlers', () => {
    const keynav = createKeynav({ ids: IDS });
    keynav.setFocusedId('a');
    Object.values(KeyboardKey).forEach((key) => {
      expect(
        keynav.handleKeyDown(new KeyboardEvent('keydown', { key, code: key })),
      ).toBe(false);
    });
    expect(keynav.focusedId).toBe('a');
  });
});

describe('destroy', () => {
  it('removes listeners and registrations', () => {
    const keynav = createKeynav({ ids: IDS });
    const element = document.createElement('button');
    const focus = vi.spyOn(element, 'focus');
    keynav.register('a', element);
    const listener = vi.fn();
    keynav.subscribe(listener);

    keynav.destroy();
    keynav.setFocusedId('a');

    expect(listener).not.toHaveBeenCalled();
    expect(focus).not.toHaveBeenCalled();
  });

  it('lets every method run afterwards without throwing', () => {
    const keynav = createKeynav({ ids: IDS });
    keynav.setFocusedId('b');
    keynav.destroy();
    const element = document.createElement('button');

    expect(() => {
      keynav.register('a', element)();
      keynav.setIds(['a']);
      keynav.setOptions({ disabledIds: ['a'] });
      keynav.setContainer(document.createElement('ul'));
      keynav.setContainer(null);
      keynav.subscribe(() => {})();
      keynav.handleKeyDown(
        new KeyboardEvent('keydown', { key: KeyboardKey.ArrowDown }),
      );
      keynav.setFocusedId('c');
      keynav.destroy();
    }).not.toThrow();
    expect(keynav.focusedId).toBe('b');
    expect(tabIndexes(keynav, IDS)).toEqual([-1, 0, -1]);
  });
});
