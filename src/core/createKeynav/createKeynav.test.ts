import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { KeyboardKey } from '@keys/KeyboardKey';
import { installFakeResizeObserver } from '@test/fakeResizeObserver';
import type { FakeResizeObserverHandle } from '@test/fakeResizeObserver';
import { stubBoundingRect, stubFixtureBoxes } from '@test/fixtureBoxes';
import type { FixtureBoxes } from '@test/fixtureBoxes';
import {
  Direction,
  KeynavLayout,
  KeynavSelection,
  SelectionModel,
  SelectMode,
} from '../enums';
import { getSpatialTargetId } from '../layouts/spatial';
import { MASONRY } from '../layouts/spatial/pickNeighbor/pickNeighbor.fixtures';
import { createSelection } from '../selection';
import { createTypeahead } from '../typeahead';
import type { Typeahead } from '../typeahead';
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

let observers: FakeResizeObserverHandle | undefined;

afterEach(() => {
  observers?.restore();
  observers = undefined;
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
  function keydown(key: KeyboardKey, init: KeyboardEventInit = {}) {
    return new KeyboardEvent('keydown', { key, ...init });
  }

  it('moves focus and returns true for each key of a vertical list', () => {
    const keynav = createKeynav({ ids: IDS });
    const elements = renderItems(IDS);
    Object.entries(elements).forEach(([id, element]) => keynav.register(id, element));
    keynav.setFocusedId('b');

    expect(keynav.handleKeyDown(keydown(KeyboardKey.ArrowDown))).toBe(true);
    expect(keynav.focusedId).toBe('c');
    expect(document.activeElement).toBe(elements.c);

    expect(keynav.handleKeyDown(keydown(KeyboardKey.ArrowUp))).toBe(true);
    expect(keynav.focusedId).toBe('b');

    expect(keynav.handleKeyDown(keydown(KeyboardKey.Home))).toBe(true);
    expect(keynav.focusedId).toBe('a');
    expect(document.activeElement).toBe(elements.a);

    expect(keynav.handleKeyDown(keydown(KeyboardKey.End))).toBe(true);
    expect(keynav.focusedId).toBe('c');
    expect(document.activeElement).toBe(elements.c);
  });

  it('returns true for Home and End even when focus is already there', () => {
    const keynav = createKeynav({ ids: IDS });
    keynav.setFocusedId('a');
    expect(keynav.handleKeyDown(keydown(KeyboardKey.Home))).toBe(true);
    expect(keynav.focusedId).toBe('a');
  });

  it('returns false and keeps focus at the edge when wrap is off', () => {
    const keynav = createKeynav({ ids: IDS });
    const listener = vi.fn();
    keynav.setFocusedId('c');
    keynav.subscribe(listener);

    expect(keynav.handleKeyDown(keydown(KeyboardKey.ArrowDown))).toBe(false);
    expect(keynav.focusedId).toBe('c');
    expect(listener).not.toHaveBeenCalled();
  });

  it('wraps past the edges when wrap is on', () => {
    const keynav = createKeynav({ ids: IDS, wrap: true });
    keynav.setFocusedId('c');
    expect(keynav.handleKeyDown(keydown(KeyboardKey.ArrowDown))).toBe(true);
    expect(keynav.focusedId).toBe('a');
    expect(keynav.handleKeyDown(keydown(KeyboardKey.ArrowUp))).toBe(true);
    expect(keynav.focusedId).toBe('c');
  });

  it('moves a horizontal list with the left and right arrows', () => {
    const keynav = createKeynav({ ids: IDS, layout: KeynavLayout.Horizontal });
    keynav.setFocusedId('b');
    expect(keynav.handleKeyDown(keydown(KeyboardKey.ArrowRight))).toBe(true);
    expect(keynav.focusedId).toBe('c');
    expect(keynav.handleKeyDown(keydown(KeyboardKey.ArrowLeft))).toBe(true);
    expect(keynav.focusedId).toBe('b');
  });

  it('swaps the horizontal arrows when rtl is true', () => {
    const keynav = createKeynav({
      ids: IDS,
      layout: KeynavLayout.Horizontal,
      rtl: true,
    });
    keynav.setFocusedId('b');
    expect(keynav.handleKeyDown(keydown(KeyboardKey.ArrowLeft))).toBe(true);
    expect(keynav.focusedId).toBe('c');
    expect(keynav.handleKeyDown(keydown(KeyboardKey.ArrowRight))).toBe(true);
    expect(keynav.focusedId).toBe('b');
  });

  it('returns false for the arrows of the other axis', () => {
    const vertical = createKeynav({ ids: IDS });
    vertical.setFocusedId('b');
    expect(vertical.handleKeyDown(keydown(KeyboardKey.ArrowRight))).toBe(false);
    expect(vertical.handleKeyDown(keydown(KeyboardKey.ArrowLeft))).toBe(false);
    expect(vertical.focusedId).toBe('b');

    const horizontal = createKeynav({ ids: IDS, layout: KeynavLayout.Horizontal });
    horizontal.setFocusedId('b');
    expect(horizontal.handleKeyDown(keydown(KeyboardKey.ArrowDown))).toBe(false);
    expect(horizontal.handleKeyDown(keydown(KeyboardKey.ArrowUp))).toBe(false);
    expect(horizontal.focusedId).toBe('b');
  });

  it('skips disabled items, including for Home and End', () => {
    const keynav = createKeynav({ ids: IDS, disabledIds: ['a', 'b'] });
    keynav.setFocusedId('c');
    expect(keynav.handleKeyDown(keydown(KeyboardKey.ArrowUp))).toBe(false);
    expect(keynav.handleKeyDown(keydown(KeyboardKey.Home))).toBe(true);
    expect(keynav.focusedId).toBe('c');

    keynav.setOptions({ disabledIds: ['b', 'c'] });
    expect(keynav.focusedId).toBe('a');
    expect(keynav.handleKeyDown(keydown(KeyboardKey.End))).toBe(true);
    expect(keynav.focusedId).toBe('a');
    expect(keynav.handleKeyDown(keydown(KeyboardKey.ArrowDown))).toBe(false);
  });

  it('starts from the tab stop when nothing is focused', () => {
    const keynav = createKeynav({ ids: IDS, disabledIds: ['a'] });
    expect(keynav.focusedId).toBeNull();
    expect(keynav.handleKeyDown(keydown(KeyboardKey.ArrowDown))).toBe(true);
    expect(keynav.focusedId).toBe('c');
  });

  it('notifies subscribers once per move', () => {
    const keynav = createKeynav({ ids: IDS });
    keynav.setFocusedId('a');
    const listener = vi.fn();
    keynav.subscribe(listener);
    keynav.handleKeyDown(keydown(KeyboardKey.ArrowDown));
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('updates the focused id before it calls focus on the element', () => {
    const keynav = createKeynav({ ids: IDS });
    const element = document.createElement('button');
    keynav.register('b', element);
    keynav.setFocusedId('a');
    let focusedIdAtFocus: string | null = null;
    vi.spyOn(element, 'focus').mockImplementation(() => {
      focusedIdAtFocus = keynav.focusedId;
    });
    keynav.handleKeyDown(keydown(KeyboardKey.ArrowDown));
    expect(focusedIdAtFocus).toBe('b');
  });

  it('moves focus state even when the target item has no element yet', () => {
    const keynav = createKeynav({ ids: IDS });
    keynav.setFocusedId('a');
    expect(keynav.handleKeyDown(keydown(KeyboardKey.ArrowDown))).toBe(true);
    expect(keynav.focusedId).toBe('b');
    expect(keynav.getTabIndex('b')).toBe(0);
  });

  it('follows layout, wrap, rtl and ids changes made with setOptions', () => {
    const keynav = createKeynav({ ids: IDS });
    keynav.setFocusedId('c');
    expect(keynav.handleKeyDown(keydown(KeyboardKey.ArrowDown))).toBe(false);

    keynav.setOptions({ wrap: true });
    expect(keynav.handleKeyDown(keydown(KeyboardKey.ArrowDown))).toBe(true);
    expect(keynav.focusedId).toBe('a');

    keynav.setOptions({ layout: KeynavLayout.Horizontal, rtl: true });
    expect(keynav.handleKeyDown(keydown(KeyboardKey.ArrowLeft))).toBe(true);
    expect(keynav.focusedId).toBe('b');

    keynav.setIds(['b', 'x']);
    expect(keynav.handleKeyDown(keydown(KeyboardKey.ArrowLeft))).toBe(true);
    expect(keynav.focusedId).toBe('x');
  });

  it('ignores keys while Alt is held', () => {
    const keynav = createKeynav({ ids: IDS });
    keynav.setFocusedId('b');
    [
      KeyboardKey.ArrowDown,
      KeyboardKey.ArrowUp,
      KeyboardKey.Home,
      KeyboardKey.End,
    ].forEach((key) => {
      expect(keynav.handleKeyDown(keydown(key, { altKey: true }))).toBe(false);
    });
    expect(keynav.focusedId).toBe('b');
  });

  it('returns false for keys a linear layout does not use', () => {
    const keynav = createKeynav({ ids: IDS });
    keynav.setFocusedId('b');
    [
      KeyboardKey.PageUp,
      KeyboardKey.PageDown,
      KeyboardKey.Enter,
      KeyboardKey.NumpadEnter,
      KeyboardKey.Space,
      KeyboardKey.Escape,
      KeyboardKey.Tab,
      KeyboardKey.F2,
      KeyboardKey.F10,
      KeyboardKey.ContextMenu,
    ].forEach((key) => {
      expect(keynav.handleKeyDown(keydown(key, { code: key }))).toBe(false);
    });
    expect(keynav.focusedId).toBe('b');
  });

  it('returns false with no enabled items', () => {
    const keynav = createKeynav({ ids: IDS, disabledIds: IDS, wrap: true });
    Object.values(KeyboardKey).forEach((key) => {
      expect(keynav.handleKeyDown(keydown(key, { code: key }))).toBe(false);
    });
    expect(keynav.focusedId).toBeNull();
  });

  it('returns false and keeps focus after destroy', () => {
    const keynav = createKeynav({ ids: IDS });
    keynav.setFocusedId('a');
    keynav.destroy();
    expect(keynav.handleKeyDown(keydown(KeyboardKey.ArrowDown))).toBe(false);
    expect(keynav.focusedId).toBe('a');
  });
});

const GRID_IDS = ['1', '2', '3', '4', '5', '6', '7', '8'];
const GRID_COLUMNS = 3;
const GRID_CELL = { width: 100, height: 50 };
const GRID_ROW_PITCH = 60;

function gridBoxes(ids: readonly string[], columns: number): FixtureBoxes {
  return Object.fromEntries(
    ids.map((id, index) => [
      id,
      {
        left: (index % columns) * (GRID_CELL.width + 10),
        top: Math.floor(index / columns) * GRID_ROW_PITCH,
        ...GRID_CELL,
      },
    ]),
  );
}

function createGrid(
  options: Partial<Parameters<typeof createKeynav>[0]> = {},
  containerHeight = 2 * GRID_ROW_PITCH + 10,
) {
  const keynav = createKeynav({
    ids: GRID_IDS,
    layout: KeynavLayout.Grid,
    columns: GRID_COLUMNS,
    ...options,
  });
  const elements = renderItems(GRID_IDS);
  stubFixtureBoxes(gridBoxes(GRID_IDS, GRID_COLUMNS), elements);
  Object.entries(elements).forEach(([id, element]) => keynav.register(id, element));
  const container = document.createElement('div');
  document.body.append(container);
  stubBoundingRect(container, { left: 0, top: 0, width: 400, height: containerHeight });
  keynav.setContainer(container);
  return { keynav, elements, container };
}

function press(keynav: Keynav, key: KeyboardKey, init: KeyboardEventInit = {}) {
  return keynav.handleKeyDown(new KeyboardEvent('keydown', { key, ...init }));
}

describe('item action keys', () => {
  interface ActionKey {
    code: string;
    init: KeyboardEventInit;
  }
  interface ActionCase {
    name: 'onActivate' | 'onRename' | 'onMenu';
    keys: ActionKey[];
  }

  const CALLBACKS: ActionCase[] = [
    {
      name: 'onActivate',
      keys: [
        { code: 'Enter', init: { key: 'Enter' } },
        { code: 'NumpadEnter', init: { key: 'Enter' } },
      ],
    },
    { name: 'onRename', keys: [{ code: 'F2', init: { key: 'F2' } }] },
    {
      name: 'onMenu',
      keys: [
        { code: 'ContextMenu', init: { key: 'ContextMenu' } },
        { code: 'F10', init: { key: 'F10', shiftKey: true } },
      ],
    },
  ];
  const OTHER_KEYS: ActionKey[] = [
    { code: 'Space', init: { key: ' ' } },
    { code: 'F10', init: { key: 'F10' } },
    { code: 'F10', init: { key: 'F10', shiftKey: true, ctrlKey: true } },
    { code: 'KeyA', init: { key: 'a' } },
  ];

  function press(keynav: Keynav, code: string, init: KeyboardEventInit = {}) {
    return keynav.handleKeyDown(
      new KeyboardEvent('keydown', { key: code, code, ...init }),
    );
  }

  function createItems(options: Partial<Parameters<typeof createKeynav>[0]> = {}) {
    const callbacks = { onActivate: vi.fn(), onRename: vi.fn(), onMenu: vi.fn() };
    const keynav = createKeynav({ ids: IDS, ...callbacks, ...options });
    return { keynav, ...callbacks };
  }

  describe.each(CALLBACKS)('$name', ({ name, keys }) => {
    it.each(keys)(
      'is called once with the focused id on $code, which returns true',
      ({ code, init }) => {
        const { keynav, ...callbacks } = createItems();
        keynav.setFocusedId('b');
        expect(press(keynav, code, init)).toBe(true);
        expect(callbacks[name]).toHaveBeenCalledTimes(1);
        expect(callbacks[name]).toHaveBeenCalledWith('b');
        const others = Object.entries(callbacks).filter(
          ([callback]) => callback !== name,
        );
        others.forEach(([, callback]) => expect(callback).not.toHaveBeenCalled());
      },
    );

    it.each(keys)(
      'returns false on $code without the callback, and does not move focus',
      ({ code, init }) => {
        const { keynav } = createItems({ [name]: undefined });
        keynav.setFocusedId('b');
        expect(press(keynav, code, init)).toBe(false);
        expect(keynav.focusedId).toBe('b');
      },
    );

    it('is called with the item in the tab order before focus has moved', () => {
      const { keynav, ...callbacks } = createItems({ disabledIds: ['a'] });
      expect(keynav.focusedId).toBeNull();
      press(keynav, keys[0].code, keys[0].init);
      expect(callbacks[name]).toHaveBeenCalledWith('b');
    });

    it('never fires when every item is disabled or there are no items', () => {
      const disabled = createItems({ disabledIds: IDS });
      expect(press(disabled.keynav, keys[0].code, keys[0].init)).toBe(false);
      const empty = createItems({ ids: [] });
      expect(press(empty.keynav, keys[0].code, keys[0].init)).toBe(false);
      expect(disabled[name]).not.toHaveBeenCalled();
      expect(empty[name]).not.toHaveBeenCalled();
    });

    it('never fires for an item that was disabled after it got focus', () => {
      const { keynav, ...callbacks } = createItems();
      keynav.setFocusedId('b');
      keynav.setOptions({ disabledIds: ['b'] });
      press(keynav, keys[0].code, keys[0].init);
      expect(callbacks[name]).not.toHaveBeenCalledWith('b');
    });

    it('uses the latest callback after setOptions', () => {
      const { keynav, ...callbacks } = createItems();
      const next = vi.fn();
      keynav.setOptions({ [name]: next });
      press(keynav, keys[0].code, keys[0].init);
      expect(next).toHaveBeenCalledTimes(1);
      expect(callbacks[name]).not.toHaveBeenCalled();
    });

    it('does nothing after destroy', () => {
      const { keynav, ...callbacks } = createItems();
      keynav.destroy();
      expect(press(keynav, keys[0].code, keys[0].init)).toBe(false);
      expect(callbacks[name]).not.toHaveBeenCalled();
    });
  });

  it.each(OTHER_KEYS)(
    'does not treat $code with $init as an item key',
    ({ code, init }) => {
      const { keynav, ...callbacks } = createItems();
      keynav.setFocusedId('b');
      press(keynav, code, init);
      Object.values(callbacks).forEach((callback) =>
        expect(callback).not.toHaveBeenCalled(),
      );
    },
  );

  it('activates with modifiers held, as Enter keeps its meaning', () => {
    const { keynav, onActivate } = createItems();
    keynav.setFocusedId('a');
    press(keynav, 'Enter', { ctrlKey: true });
    expect(onActivate).toHaveBeenCalledWith('a');
  });

  it('keeps moving focus with the other keys when callbacks are given', () => {
    const { keynav, onActivate } = createItems();
    keynav.setFocusedId('a');
    expect(press(keynav, 'ArrowDown')).toBe(true);
    expect(keynav.focusedId).toBe('b');
    expect(onActivate).not.toHaveBeenCalled();
  });

  it('is exposed as handleActionKey for hosts that own focus, without moving focus', () => {
    const { keynav, onActivate } = createItems();
    keynav.setFocusedId('c');
    const enter = new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter' });
    expect(keynav.handleActionKey(enter)).toBe(true);
    expect(onActivate).toHaveBeenCalledWith('c');
    const arrow = new KeyboardEvent('keydown', { key: 'ArrowUp', code: 'ArrowUp' });
    expect(keynav.handleActionKey(arrow)).toBe(false);
    expect(keynav.focusedId).toBe('c');
  });

  describe('with selection', () => {
    it('only activates on Enter in multiple selection with the toggle model', () => {
      const onSelectedIdsChange = vi.fn();
      const { keynav, onActivate } = createItems({
        selection: KeynavSelection.Multiple,
        selectionModel: SelectionModel.Toggle,
        selectionHandler: createSelection,
        onSelectedIdsChange,
      });
      keynav.setFocusedId('b');
      expect(press(keynav, 'Enter')).toBe(true);
      expect(onActivate).toHaveBeenCalledWith('b');
      expect(keynav.selectedIds).toEqual([]);
      expect(onSelectedIdsChange).not.toHaveBeenCalled();
      press(keynav, 'Space', { key: ' ' });
      expect(keynav.selectedIds).toEqual(['b']);
      expect(onActivate).toHaveBeenCalledTimes(1);
    });

    it('does not select with Enter in the replace model either', () => {
      const { keynav, onActivate } = createItems({
        selection: KeynavSelection.Multiple,
        selectionHandler: createSelection,
      });
      keynav.setFocusedId('b');
      press(keynav, 'Enter');
      expect(onActivate).toHaveBeenCalledWith('b');
      expect(keynav.selectedIds).toEqual([]);
    });
  });
});

describe('pausing while editing', () => {
  const FRUIT = ['apple', 'banana', 'blueberry', 'cherry'];
  const NAMES: Record<string, string> = {
    apple: 'Apple',
    banana: 'Banana',
    blueberry: 'Blueberry',
    cherry: 'Cherry',
  };

  function createFruit(options: Partial<Parameters<typeof createKeynav>[0]> = {}) {
    const callbacks = { onActivate: vi.fn(), onRename: vi.fn(), onMenu: vi.fn() };
    const onSelectedIdsChange = vi.fn();
    const keynav = createKeynav({
      ids: FRUIT,
      typeaheadHandler: createTypeahead,
      selection: KeynavSelection.Multiple,
      selectionHandler: createSelection,
      onSelectedIdsChange,
      ...callbacks,
      ...options,
    });
    const elements = renderItems(FRUIT);
    Object.entries(elements).forEach(([id, element]) => {
      element.textContent = NAMES[id];
      keynav.register(id, element);
    });
    const input = document.createElement('input');
    elements.banana.append(input);
    return { keynav, elements, input, callbacks, onSelectedIdsChange };
  }

  /** A key press dispatched on `target`, as the browser does before the handler reads it. */
  function pressOn(target: HTMLElement, key: string, init: KeyboardEventInit = {}) {
    const event = new KeyboardEvent('keydown', {
      key,
      code: key === ' ' ? KeyboardKey.Space : key,
      bubbles: true,
      ...init,
    });
    target.dispatchEvent(event);
    return event;
  }

  const PAUSED_KEYS = [
    { name: 'an arrow', key: 'ArrowDown', init: {} },
    { name: 'Home', key: 'Home', init: {} },
    { name: 'a letter', key: 'c', init: {} },
    { name: 'Space', key: ' ', init: {} },
    { name: 'Enter', key: 'Enter', init: {} },
    { name: 'F2', key: 'F2', init: {} },
    { name: 'Shift+F10', key: 'F10', init: { shiftKey: true } },
    { name: 'Shift+ArrowDown', key: 'ArrowDown', init: { shiftKey: true } },
  ];

  it.each(PAUSED_KEYS)(
    'ignores $name in an input inside an item: no move, no callback, no selection',
    ({ key, init }) => {
      const { keynav, input, callbacks, onSelectedIdsChange } = createFruit();
      keynav.setFocusedId('banana');
      const event = pressOn(input, key, init);
      expect(keynav.handleKeyDown(event)).toBe(false);
      expect(keynav.focusedId).toBe('banana');
      expect(keynav.selectedIds).toEqual([]);
      expect(onSelectedIdsChange).not.toHaveBeenCalled();
      Object.values(callbacks).forEach((callback) =>
        expect(callback).not.toHaveBeenCalled(),
      );
    },
  );

  it('ignores the keys in the toggle model too', () => {
    const { keynav, input } = createFruit({ selectionModel: SelectionModel.Toggle });
    keynav.setFocusedId('banana');
    expect(keynav.handleKeyDown(pressOn(input, ' '))).toBe(false);
    expect(keynav.selectedIds).toEqual([]);
  });

  it('pauses the three methods a host calls itself', () => {
    const { keynav, input, callbacks } = createFruit();
    keynav.setFocusedId('banana');
    expect(keynav.getTargetId(pressOn(input, 'ArrowDown'))).toBeNull();
    expect(keynav.handleSelectionKey(pressOn(input, 'ArrowDown'), 'blueberry')).toBe(
      false,
    );
    expect(keynav.handleSelectionKey(pressOn(input, ' ', { shiftKey: true }))).toBe(
      false,
    );
    expect(keynav.handleActionKey(pressOn(input, 'Enter'))).toBe(false);
    expect(callbacks.onActivate).not.toHaveBeenCalled();
    expect(keynav.selectedIds).toEqual([]);
  });

  it('does not feed the typeahead buffer while editing', () => {
    vi.useFakeTimers();
    const { keynav, elements, input } = createFruit();
    keynav.setFocusedId('apple');
    keynav.handleKeyDown(pressOn(input, 'c'));
    keynav.handleKeyDown(pressOn(input, 'c'));
    expect(keynav.focusedId).toBe('apple');
    // A fed buffer would hold "ccb" here and match nothing.
    keynav.handleKeyDown(pressOn(elements.apple, 'b'));
    expect(keynav.focusedId).toBe('banana');
    vi.useRealTimers();
  });

  it('leaves Escape to the app: it is not consumed and not paused', () => {
    const { keynav, input } = createFruit();
    keynav.setFocusedId('banana');
    expect(keynav.handleKeyDown(pressOn(input, 'Escape'))).toBe(false);
    expect(keynav.focusedId).toBe('banana');
  });

  it('still handles a checkbox, a radio and a button inside an item', () => {
    for (const type of ['checkbox', 'radio', 'button']) {
      const { keynav, elements } = createFruit();
      const control = document.createElement('input');
      control.type = type;
      elements.banana.append(control);
      keynav.setFocusedId('banana');
      expect(keynav.handleKeyDown(pressOn(control, 'ArrowDown'))).toBe(true);
      expect(keynav.focusedId).toBe('blueberry');
    }
    const { keynav, elements } = createFruit();
    const button = document.createElement('button');
    elements.banana.append(button);
    keynav.setFocusedId('banana');
    expect(keynav.handleKeyDown(pressOn(button, 'ArrowDown'))).toBe(true);
  });

  it('handles keys again once the target is no longer editable', () => {
    const { keynav, elements, input } = createFruit();
    keynav.setFocusedId('banana');
    expect(keynav.handleKeyDown(pressOn(input, 'ArrowDown'))).toBe(false);
    expect(keynav.handleKeyDown(pressOn(elements.banana, 'ArrowDown'))).toBe(true);
    expect(keynav.focusedId).toBe('blueberry');
  });

  it('pauses in a textarea, a select and a contenteditable element', () => {
    const { keynav, elements } = createFruit();
    const editable = document.createElement('span');
    editable.setAttribute('contenteditable', 'true');
    const fields = [
      document.createElement('textarea'),
      document.createElement('select'),
      editable,
    ];
    fields.forEach((field) => elements.banana.append(field));
    keynav.setFocusedId('banana');
    for (const field of fields) {
      expect(keynav.handleKeyDown(pressOn(field, 'ArrowDown'))).toBe(false);
    }
    expect(keynav.focusedId).toBe('banana');
  });

  it('still handles a key press that has no target', () => {
    const { keynav } = createFruit();
    keynav.setFocusedId('banana');
    expect(
      keynav.handleKeyDown(new KeyboardEvent('keydown', { key: 'ArrowDown' })),
    ).toBe(true);
  });
});

describe('getTargetId', () => {
  it('returns the id handleKeyDown would move to, without moving', () => {
    const keynav = createKeynav({ ids: IDS });
    const elements = renderItems(IDS);
    Object.entries(elements).forEach(([id, element]) => keynav.register(id, element));
    keynav.setFocusedId('a');
    const listener = vi.fn();
    keynav.subscribe(listener);
    const focus = vi.spyOn(elements.b, 'focus');

    const event = new KeyboardEvent('keydown', { key: KeyboardKey.ArrowDown });
    expect(keynav.getTargetId(event)).toBe('b');
    expect(keynav.focusedId).toBe('a');
    expect(listener).not.toHaveBeenCalled();
    expect(focus).not.toHaveBeenCalled();
  });

  it('returns null for a key handleKeyDown does not handle', () => {
    const keynav = createKeynav({ ids: IDS });
    keynav.setFocusedId('c');
    expect(
      keynav.getTargetId(new KeyboardEvent('keydown', { key: KeyboardKey.ArrowDown })),
    ).toBeNull();
    expect(
      keynav.getTargetId(new KeyboardEvent('keydown', { key: KeyboardKey.Enter })),
    ).toBeNull();
  });

  it('uses the grid layout', () => {
    const keynav = createKeynav({
      ids: GRID_IDS,
      layout: KeynavLayout.Grid,
      columns: GRID_COLUMNS,
    });
    keynav.setFocusedId('2');
    expect(
      keynav.getTargetId(new KeyboardEvent('keydown', { key: KeyboardKey.ArrowDown })),
    ).toBe('5');
  });

  it('returns null after destroy', () => {
    const keynav = createKeynav({ ids: IDS });
    keynav.setFocusedId('a');
    keynav.destroy();
    expect(
      keynav.getTargetId(new KeyboardEvent('keydown', { key: KeyboardKey.ArrowDown })),
    ).toBeNull();
  });
});

describe('handleKeyDown in a grid', () => {
  it('moves focus one cell with the arrows and returns true', () => {
    const { keynav, elements } = createGrid();
    keynav.setFocusedId('2');
    expect(press(keynav, KeyboardKey.ArrowDown)).toBe(true);
    expect(keynav.focusedId).toBe('5');
    expect(document.activeElement).toBe(elements['5']);
    expect(press(keynav, KeyboardKey.ArrowRight)).toBe(true);
    expect(keynav.focusedId).toBe('6');
    expect(press(keynav, KeyboardKey.ArrowUp)).toBe(true);
    expect(keynav.focusedId).toBe('3');
    expect(press(keynav, KeyboardKey.ArrowLeft)).toBe(true);
    expect(keynav.focusedId).toBe('2');
  });

  it('goes to the last item when Down leaves a column the last row lacks', () => {
    const { keynav } = createGrid();
    keynav.setFocusedId('6');
    expect(press(keynav, KeyboardKey.ArrowDown)).toBe(true);
    expect(keynav.focusedId).toBe('8');
  });

  it('handles Home, End and the Ctrl and Cmd corners', () => {
    const { keynav } = createGrid();
    keynav.setFocusedId('5');
    expect(press(keynav, KeyboardKey.Home)).toBe(true);
    expect(keynav.focusedId).toBe('4');
    expect(press(keynav, KeyboardKey.End)).toBe(true);
    expect(keynav.focusedId).toBe('6');
    expect(press(keynav, KeyboardKey.End, { ctrlKey: true })).toBe(true);
    expect(keynav.focusedId).toBe('8');
    expect(press(keynav, KeyboardKey.Home, { metaKey: true })).toBe(true);
    expect(keynav.focusedId).toBe('1');
  });

  it('returns false and keeps focus at a row edge when wrap is off', () => {
    const { keynav } = createGrid();
    const listener = vi.fn();
    keynav.setFocusedId('3');
    keynav.subscribe(listener);
    expect(press(keynav, KeyboardKey.ArrowRight)).toBe(false);
    expect(keynav.focusedId).toBe('3');
    expect(listener).not.toHaveBeenCalled();
  });

  it('moves to the next and previous row at a row edge when wrap is on', () => {
    const { keynav } = createGrid({ wrap: true });
    keynav.setFocusedId('3');
    expect(press(keynav, KeyboardKey.ArrowRight)).toBe(true);
    expect(keynav.focusedId).toBe('4');
    expect(press(keynav, KeyboardKey.ArrowLeft)).toBe(true);
    expect(keynav.focusedId).toBe('3');
  });

  it('moves by the rows visible in the container with Page Up and Page Down', () => {
    const { keynav } = createGrid();
    keynav.setFocusedId('1');
    expect(press(keynav, KeyboardKey.PageDown)).toBe(true);
    expect(keynav.focusedId).toBe('7');
    expect(press(keynav, KeyboardKey.PageDown)).toBe(false);
    expect(press(keynav, KeyboardKey.PageUp)).toBe(true);
    expect(keynav.focusedId).toBe('1');
  });

  it('moves one row per page when no container was set', () => {
    const { keynav } = createGrid();
    keynav.setContainer(null);
    keynav.setFocusedId('1');
    expect(press(keynav, KeyboardKey.PageDown)).toBe(true);
    expect(keynav.focusedId).toBe('4');
  });

  it('infers the columns from the registered boxes when columns is not set', () => {
    const { keynav } = createGrid({ columns: undefined });
    keynav.setFocusedId('2');
    expect(press(keynav, KeyboardKey.ArrowDown)).toBe(true);
    expect(keynav.focusedId).toBe('5');
  });

  it('follows a columns change made with setOptions', () => {
    const { keynav } = createGrid();
    keynav.setFocusedId('1');
    keynav.setOptions({ columns: 4 });
    expect(press(keynav, KeyboardKey.ArrowDown)).toBe(true);
    expect(keynav.focusedId).toBe('5');
  });

  it('skips disabled cells and starts from the tab stop when nothing is focused', () => {
    const { keynav } = createGrid({ disabledIds: ['1', '5'] });
    expect(keynav.focusedId).toBeNull();
    expect(press(keynav, KeyboardKey.ArrowDown)).toBe(true);
    expect(keynav.focusedId).toBe('8');
  });

  it('ignores keys while Alt is held and keys it does not use', () => {
    const { keynav } = createGrid();
    keynav.setFocusedId('2');
    expect(press(keynav, KeyboardKey.ArrowDown, { altKey: true })).toBe(false);
    expect(press(keynav, KeyboardKey.Enter)).toBe(false);
    expect(keynav.focusedId).toBe('2');
  });

  it('returns false after destroy', () => {
    const { keynav } = createGrid();
    keynav.setFocusedId('2');
    keynav.destroy();
    expect(press(keynav, KeyboardKey.ArrowDown)).toBe(false);
    expect(keynav.focusedId).toBe('2');
  });
});

const ARROW_KEYS: Record<Direction, KeyboardKey> = {
  [Direction.Up]: KeyboardKey.ArrowUp,
  [Direction.Down]: KeyboardKey.ArrowDown,
  [Direction.Left]: KeyboardKey.ArrowLeft,
  [Direction.Right]: KeyboardKey.ArrowRight,
};

/** A controller over the masonry fixture, registered in document order. */
function createMasonry(
  options: Partial<Parameters<typeof createKeynav>[0]> = {},
  { laidOut = true }: { laidOut?: boolean } = {},
) {
  const keynav = createKeynav({
    ids: MASONRY.ids,
    layout: KeynavLayout.Spatial,
    spatialHandler: getSpatialTargetId,
    ...options,
  });
  const elements = renderItems(MASONRY.ids);
  const restore = laidOut ? stubFixtureBoxes(MASONRY.boxes, elements) : () => {};
  MASONRY.ids.forEach((id) => keynav.register(id, elements[id]));
  return { keynav, elements, restore };
}

describe('handleKeyDown in the spatial layout', () => {
  it('moves focus to the id pickNeighbor picks for each arrow from each item', () => {
    Object.values(Direction).forEach((direction) => {
      MASONRY.ids.forEach((id) => {
        const { keynav, elements } = createMasonry();
        keynav.setFocusedId(id);
        const expected = MASONRY.results[direction][id];

        expect(press(keynav, ARROW_KEYS[direction]), `${direction} from ${id}`).toBe(
          expected !== null,
        );
        expect(keynav.focusedId).toBe(expected ?? id);
        if (expected !== null) expect(document.activeElement).toBe(elements[expected]);
      });
    });
  });

  it('starts from the tab stop when nothing is focused', () => {
    const { keynav } = createMasonry();
    expect(press(keynav, KeyboardKey.ArrowRight)).toBe(true);
    expect(keynav.focusedId).toBe(MASONRY.results[Direction.Right][MASONRY.ids[0]]);
  });

  it('skips disabled items', () => {
    const { keynav } = createMasonry({ disabledIds: ['B1'] });
    keynav.setFocusedId('A1');
    expect(press(keynav, KeyboardKey.ArrowRight)).toBe(true);
    expect(keynav.focusedId).toBe('B2');
  });

  it('wraps to the farthest item of the same band at an edge when wrap is on', () => {
    const { keynav } = createMasonry({ wrap: true });
    keynav.setFocusedId('C1');
    expect(press(keynav, KeyboardKey.ArrowRight)).toBe(true);
    expect(keynav.focusedId).toBe('A1');
    expect(press(keynav, KeyboardKey.ArrowLeft)).toBe(true);
    expect(keynav.focusedId).toBe('C1');
  });

  it('stops at an edge when wrap is off', () => {
    const { keynav } = createMasonry();
    keynav.setFocusedId('C1');
    expect(press(keynav, KeyboardKey.ArrowRight)).toBe(false);
    expect(keynav.focusedId).toBe('C1');
  });

  it('goes to the first and last enabled item in document order for Home and End', () => {
    const { keynav } = createMasonry({ disabledIds: ['A1'] });
    keynav.setFocusedId('B2');
    expect(press(keynav, KeyboardKey.Home)).toBe(true);
    expect(keynav.focusedId).toBe(MASONRY.ids[1]);
    expect(press(keynav, KeyboardKey.End)).toBe(true);
    expect(keynav.focusedId).toBe(MASONRY.ids[MASONRY.ids.length - 1]);
  });

  it('swaps Left and Right when rtl is on', () => {
    const { keynav } = createMasonry({ rtl: true });
    keynav.setFocusedId('A1');
    expect(press(keynav, KeyboardKey.ArrowLeft)).toBe(true);
    expect(keynav.focusedId).toBe(MASONRY.results[Direction.Right].A1);
  });

  it('uses rowTolerance for the band, and follows setOptions', () => {
    const { keynav } = createMasonry();
    keynav.setFocusedId('A1');
    expect(press(keynav, KeyboardKey.ArrowDown)).toBe(true);
    expect(keynav.focusedId).toBe(MASONRY.results[Direction.Down].A1);

    keynav.setFocusedId('A1');
    keynav.setOptions({ rowTolerance: 120 });
    expect(press(keynav, KeyboardKey.ArrowDown)).toBe(true);
    expect(keynav.focusedId).toBe('B2');
  });

  it('does not handle other keys or Alt, and getTargetId changes nothing', () => {
    const { keynav } = createMasonry();
    keynav.setFocusedId('B2');
    expect(press(keynav, KeyboardKey.PageDown)).toBe(false);
    expect(press(keynav, KeyboardKey.ArrowRight, { altKey: true })).toBe(false);
    const listener = vi.fn();
    keynav.subscribe(listener);
    const event = new KeyboardEvent('keydown', { key: KeyboardKey.ArrowRight });
    expect(keynav.getTargetId(event)).toBe(MASONRY.results[Direction.Right].B2);
    expect(keynav.focusedId).toBe('B2');
    expect(listener).not.toHaveBeenCalled();
  });

  it('reads each box at most once for a key press that wraps', () => {
    const { keynav, elements } = createMasonry({ wrap: true });
    const reads = countRects(elements);
    keynav.setFocusedId('C1');

    expect(press(keynav, KeyboardKey.ArrowRight)).toBe(true);
    Object.entries(reads).forEach(([id, spy]) => {
      expect(spy.mock.calls.length, `box of ${id}`).toBeLessThanOrEqual(1);
    });
  });

  it('has no aria indices', () => {
    const { keynav } = createMasonry();
    expect(keynav.getAriaIndices('A1')).toBeNull();
  });
});

describe('the spatial layout before the items have a layout', () => {
  it('behaves like a vertical list: ArrowDown and ArrowUp, and not the horizontal arrows', () => {
    const { keynav } = createMasonry({}, { laidOut: false });
    keynav.setFocusedId('B1');
    expect(press(keynav, KeyboardKey.ArrowDown)).toBe(true);
    expect(keynav.focusedId).toBe(MASONRY.ids[2]);
    expect(press(keynav, KeyboardKey.ArrowUp)).toBe(true);
    expect(keynav.focusedId).toBe('B1');
    expect(press(keynav, KeyboardKey.ArrowRight)).toBe(false);
    expect(press(keynav, KeyboardKey.ArrowLeft)).toBe(false);
    expect(keynav.focusedId).toBe('B1');
  });

  it('wraps like a vertical list', () => {
    const { keynav } = createMasonry({ wrap: true }, { laidOut: false });
    keynav.setFocusedId(MASONRY.ids[MASONRY.ids.length - 1]);
    expect(press(keynav, KeyboardKey.ArrowDown)).toBe(true);
    expect(keynav.focusedId).toBe(MASONRY.ids[0]);
  });

  it('behaves like a grid when columns is set', () => {
    const { keynav } = createMasonry({ columns: 3 }, { laidOut: false });
    keynav.setFocusedId(MASONRY.ids[0]);
    expect(press(keynav, KeyboardKey.ArrowDown)).toBe(true);
    expect(keynav.focusedId).toBe(MASONRY.ids[3]);
    expect(press(keynav, KeyboardKey.ArrowRight)).toBe(true);
    expect(keynav.focusedId).toBe(MASONRY.ids[4]);
  });

  it('uses the spatial layout as soon as an item has a box', () => {
    const { keynav, elements } = createMasonry({}, { laidOut: false });
    keynav.setFocusedId('B1');
    expect(press(keynav, KeyboardKey.ArrowRight)).toBe(false);

    stubFixtureBoxes(MASONRY.boxes, elements);
    expect(press(keynav, KeyboardKey.ArrowRight)).toBe(true);
    expect(keynav.focusedId).toBe(MASONRY.results[Direction.Right].B1);
  });

  it('is used once any one item has a box, and items without a box sit at the origin', () => {
    const { keynav, elements } = createMasonry({}, { laidOut: false });
    stubBoundingRect(elements.A1, MASONRY.boxes.A1);
    stubBoundingRect(elements.C1, MASONRY.boxes.C1);
    keynav.setFocusedId('A1');
    expect(press(keynav, KeyboardKey.ArrowRight)).toBe(true);
    expect(keynav.focusedId).toBe('C1');
  });

  it('does not measure anything for the other layouts', () => {
    const keynav = createKeynav({ ids: MASONRY.ids, layout: KeynavLayout.Vertical });
    const elements = renderItems(MASONRY.ids);
    MASONRY.ids.forEach((id) => keynav.register(id, elements[id]));
    const reads = countRects(elements);
    keynav.setFocusedId('A1');
    expect(press(keynav, KeyboardKey.ArrowDown)).toBe(true);
    Object.values(reads).forEach((spy) => expect(spy).not.toHaveBeenCalled());
  });
});

describe('the spatial layout without a spatial handler', () => {
  it('behaves like a vertical list even when the items have boxes, and measures nothing', () => {
    const { keynav, elements } = createMasonry({ spatialHandler: undefined });
    const reads = countRects(elements);
    keynav.setFocusedId('A1');
    expect(press(keynav, KeyboardKey.ArrowRight)).toBe(false);
    expect(press(keynav, KeyboardKey.ArrowDown)).toBe(true);
    expect(keynav.focusedId).toBe(MASONRY.ids[1]);
    expect(press(keynav, KeyboardKey.End)).toBe(true);
    expect(keynav.focusedId).toBe(MASONRY.ids[MASONRY.ids.length - 1]);
    Object.values(reads).forEach((spy) => expect(spy).not.toHaveBeenCalled());
  });

  it('behaves like a grid when columns is set', () => {
    const { keynav } = createMasonry({ spatialHandler: undefined, columns: 3 });
    keynav.setFocusedId(MASONRY.ids[0]);
    expect(press(keynav, KeyboardKey.ArrowDown)).toBe(true);
    expect(keynav.focusedId).toBe(MASONRY.ids[3]);
  });

  it('uses a handler passed later with setOptions, and calls it with the navigation state', () => {
    const spatialHandler = vi.fn(() => 'C3');
    const { keynav } = createMasonry({ spatialHandler: undefined, wrap: true });
    keynav.setFocusedId('A1');
    keynav.setOptions({ spatialHandler, rowTolerance: 12, rtl: true });
    const event = new KeyboardEvent('keydown', { key: KeyboardKey.ArrowRight });
    expect(keynav.handleKeyDown(event)).toBe(true);
    expect(keynav.focusedId).toBe('C3');
    expect(spatialHandler).toHaveBeenCalledTimes(1);
    expect(spatialHandler).toHaveBeenCalledWith(
      event,
      expect.objectContaining({
        ids: MASONRY.ids,
        currentId: 'A1',
        wrap: true,
        rtl: true,
        rowTolerance: 12,
      }),
    );
  });
});

describe('getAriaIndices', () => {
  it.each([
    ['1', 1, 1],
    ['3', 1, 3],
    ['5', 2, 2],
    ['8', 3, 2],
  ])('gives item %s row %s and column %s in a grid', (id, row, column) => {
    const { keynav } = createGrid();
    expect(keynav.getAriaIndices(id)).toEqual({
      'aria-rowindex': row,
      'aria-colindex': column,
    });
  });

  it('uses the columns inferred from the registered boxes', () => {
    const { keynav } = createGrid({ columns: undefined });
    expect(keynav.getAriaIndices('6')).toEqual({
      'aria-rowindex': 2,
      'aria-colindex': 3,
    });
  });

  it('gives disabled items their indices', () => {
    const { keynav } = createGrid({ disabledIds: ['5'] });
    expect(keynav.getAriaIndices('5')).toEqual({
      'aria-rowindex': 2,
      'aria-colindex': 2,
    });
  });

  it('follows columns and ids changes', () => {
    const { keynav } = createGrid();
    keynav.setOptions({ columns: 4 });
    expect(keynav.getAriaIndices('6')).toEqual({
      'aria-rowindex': 2,
      'aria-colindex': 2,
    });
    keynav.setIds(['6', '7']);
    expect(keynav.getAriaIndices('6')).toEqual({
      'aria-rowindex': 1,
      'aria-colindex': 1,
    });
    expect(keynav.getAriaIndices('1')).toBeNull();
  });

  it('returns null for an unknown id', () => {
    const { keynav } = createGrid();
    expect(keynav.getAriaIndices('9')).toBeNull();
  });

  it('returns null outside the grid layout', () => {
    [KeynavLayout.Vertical, KeynavLayout.Horizontal, KeynavLayout.Spatial].forEach(
      (layout) => {
        const keynav = createKeynav({ ids: IDS, layout });
        expect(keynav.getAriaIndices('a')).toBeNull();
      },
    );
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

const FOUR_COLUMNS = 4;

/** Counts every `getBoundingClientRect` call on the already stubbed grid elements. */
function countRects(elements: Record<string, HTMLElement>) {
  return Object.fromEntries(
    Object.entries(elements).map(([id, element]) => {
      const spy = vi.fn(element.getBoundingClientRect.bind(element));
      element.getBoundingClientRect = spy;
      return [id, spy];
    }),
  );
}

describe('measuring boxes', () => {
  it('reads each box once in a Page key press, though it measures the row pitch', () => {
    const { keynav, elements, container } = createGrid({ columns: undefined });
    const reads = countRects(elements);
    const containerRead = vi.spyOn(container, 'getBoundingClientRect');
    keynav.setFocusedId('2');

    expect(press(keynav, KeyboardKey.PageDown)).toBe(true);
    expect(keynav.focusedId).toBe('8');

    Object.entries(reads).forEach(([id, spy]) => {
      expect(spy.mock.calls.length, `box of ${id}`).toBeLessThanOrEqual(1);
    });
    expect(reads['1']).toHaveBeenCalledTimes(1);
    expect(containerRead).toHaveBeenCalledTimes(1);
  });

  it.each([
    KeyboardKey.ArrowUp,
    KeyboardKey.ArrowDown,
    KeyboardKey.ArrowLeft,
    KeyboardKey.ArrowRight,
    KeyboardKey.Home,
    KeyboardKey.End,
    KeyboardKey.PageUp,
    KeyboardKey.PageDown,
  ])('reads each box at most once for %s, with disabled items to skip', (key) => {
    const { keynav, elements, container } = createGrid({
      columns: undefined,
      disabledIds: ['3', '5', '8'],
    });
    const reads = countRects(elements);
    const containerRead = vi.spyOn(container, 'getBoundingClientRect');
    keynav.setFocusedId('4');

    press(keynav, key);

    Object.entries(reads).forEach(([id, spy]) => {
      expect(spy.mock.calls.length, `box of ${id}`).toBeLessThanOrEqual(1);
    });
    expect(containerRead.mock.calls.length).toBeLessThanOrEqual(1);
  });

  it('reads each box once when a key press only asks for the target', () => {
    const { keynav, elements } = createGrid({ columns: undefined });
    const reads = countRects(elements);
    keynav.setFocusedId('2');
    keynav.getTargetId(new KeyboardEvent('keydown', { key: KeyboardKey.PageUp }));
    expect(reads['1']).toHaveBeenCalledTimes(1);
  });

  it('measures every key press afresh when there is no ResizeObserver', () => {
    const { keynav, elements } = createGrid({ columns: undefined });
    keynav.setFocusedId('1');
    expect(press(keynav, KeyboardKey.ArrowDown)).toBe(true);
    expect(keynav.focusedId).toBe('4');

    stubFixtureBoxes(gridBoxes(GRID_IDS, FOUR_COLUMNS), elements);
    keynav.setFocusedId('1');
    expect(press(keynav, KeyboardKey.ArrowDown)).toBe(true);
    expect(keynav.focusedId).toBe('5');
  });

  it('reads the boxes once for the aria indices of every item while observing', () => {
    observers = installFakeResizeObserver();
    const { keynav, elements } = createGrid({ columns: undefined });
    const reads = countRects(elements);
    GRID_IDS.forEach((id) => keynav.getAriaIndices(id));
    expect(reads['1']).toHaveBeenCalledTimes(1);
  });

  it('reads the boxes for every aria index call when there is no observer', () => {
    const { keynav, elements } = createGrid({ columns: undefined });
    const reads = countRects(elements);
    GRID_IDS.forEach((id) => keynav.getAriaIndices(id));
    expect(reads['1']).toHaveBeenCalledTimes(GRID_IDS.length);
  });
});

describe('the container observer', () => {
  it('watches the container when the grid infers its columns', () => {
    observers = installFakeResizeObserver();
    const { container } = createGrid({ columns: undefined });
    expect(observers.instances).toHaveLength(1);
    expect(observers.instances[0].observed).toEqual([container]);
  });

  it('does not watch a grid with a fixed number of columns', () => {
    observers = installFakeResizeObserver();
    createGrid();
    expect(observers.instances).toHaveLength(0);
  });

  it.each([KeynavLayout.Vertical, KeynavLayout.Horizontal])(
    'does not watch the %s layout',
    (layout) => {
      observers = installFakeResizeObserver();
      const keynav = createKeynav({ ids: IDS, layout });
      keynav.setContainer(document.createElement('ul'));
      expect(observers.instances).toHaveLength(0);
    },
  );

  it('does not watch the spatial layout without a spatial handler', () => {
    observers = installFakeResizeObserver();
    const keynav = createKeynav({ ids: IDS, layout: KeynavLayout.Spatial });
    keynav.setContainer(document.createElement('ul'));
    expect(observers.instances).toHaveLength(0);
  });

  it('watches the spatial layout with a spatial handler', () => {
    observers = installFakeResizeObserver();
    const keynav = createKeynav({
      ids: IDS,
      layout: KeynavLayout.Spatial,
      spatialHandler: getSpatialTargetId,
    });
    const container = document.createElement('ul');
    keynav.setContainer(container);
    expect(observers.instances[0].observed).toEqual([container]);
  });

  it('starts and stops with the layout options', () => {
    observers = installFakeResizeObserver();
    const keynav = createKeynav({ ids: GRID_IDS });
    keynav.setContainer(document.createElement('div'));
    expect(observers.instances).toHaveLength(0);

    keynav.setOptions({ layout: KeynavLayout.Grid });
    expect(observers.instances).toHaveLength(1);
    expect(observers.instances[0].disconnectCount).toBe(0);

    keynav.setOptions({ columns: GRID_COLUMNS });
    expect(observers.instances[0].disconnectCount).toBe(1);
  });

  it('keeps reading the old boxes until the container resizes', () => {
    observers = installFakeResizeObserver();
    const { keynav, elements } = createGrid({ columns: undefined });
    keynav.setFocusedId('1');
    press(keynav, KeyboardKey.ArrowDown);
    expect(keynav.focusedId).toBe('4');

    stubFixtureBoxes(gridBoxes(GRID_IDS, FOUR_COLUMNS), elements);
    keynav.setFocusedId('1');
    press(keynav, KeyboardKey.ArrowDown);
    expect(keynav.focusedId).toBe('4');

    observers.instances[0].trigger();
    keynav.setFocusedId('1');
    press(keynav, KeyboardKey.ArrowDown);
    expect(keynav.focusedId).toBe('5');
  });

  describe('invalidates the cache', () => {
    function setupObserved() {
      observers = installFakeResizeObserver();
      const grid = createGrid({ columns: undefined });
      const reads = countRects(grid.elements);
      grid.keynav.setFocusedId('2');
      press(grid.keynav, KeyboardKey.ArrowDown);
      expect(reads['1']).toHaveBeenCalledTimes(1);
      press(grid.keynav, KeyboardKey.ArrowUp);
      expect(reads['1']).toHaveBeenCalledTimes(1);
      return { ...grid, reads, observer: observers.instances[0] };
    }

    it('when the container resizes', () => {
      const { keynav, reads, observer } = setupObserved();
      observer.trigger();
      press(keynav, KeyboardKey.ArrowDown);
      expect(reads['1']).toHaveBeenCalledTimes(2);
    });

    it('when an item registers', () => {
      const { keynav, reads, elements } = setupObserved();
      keynav.register('4', elements['4']);
      press(keynav, KeyboardKey.ArrowDown);
      expect(reads['1']).toHaveBeenCalledTimes(2);
    });

    it('when an item unregisters', () => {
      const { keynav, reads, elements } = setupObserved();
      const unregister = keynav.register('4', elements['4']);
      press(keynav, KeyboardKey.ArrowDown);
      expect(reads['1']).toHaveBeenCalledTimes(2);
      unregister();
      press(keynav, KeyboardKey.ArrowUp);
      expect(reads['1']).toHaveBeenCalledTimes(3);
    });

    it('when the ids change', () => {
      const { keynav, reads } = setupObserved();
      keynav.setIds([...GRID_IDS]);
      press(keynav, KeyboardKey.ArrowDown);
      expect(reads['1']).toHaveBeenCalledTimes(2);
    });

    it('when the options change', () => {
      const { keynav, reads } = setupObserved();
      keynav.setOptions({ wrap: true });
      press(keynav, KeyboardKey.ArrowDown);
      expect(reads['1']).toHaveBeenCalledTimes(2);
    });

    it('when the container changes', () => {
      const { keynav, reads } = setupObserved();
      keynav.setContainer(document.createElement('div'));
      press(keynav, KeyboardKey.ArrowDown);
      expect(reads['1']).toHaveBeenCalledTimes(2);
    });

    it('so a removed first item changes the inferred columns', () => {
      const { keynav, elements } = setupObserved();
      keynav.setFocusedId('3');
      const unregister = keynav.register('1', elements['1']);
      unregister();
      press(keynav, KeyboardKey.ArrowDown);
      expect(keynav.focusedId).toBe('5');
    });
  });

  it('disconnects on destroy', () => {
    observers = installFakeResizeObserver();
    const { keynav } = createGrid({ columns: undefined });
    keynav.destroy();
    expect(observers.instances[0].disconnectCount).toBe(1);
    expect(observers.instances[0].observed).toEqual([]);
  });

  it('does not watch a container set after destroy', () => {
    observers = installFakeResizeObserver();
    const keynav = createKeynav({ ids: GRID_IDS, layout: KeynavLayout.Grid });
    keynav.destroy();
    keynav.setContainer(document.createElement('div'));
    expect(observers.instances).toHaveLength(0);
  });

  it('still navigates with no ResizeObserver at all', () => {
    expect(typeof ResizeObserver).toBe('undefined');
    const { keynav } = createGrid({ columns: undefined });
    keynav.setFocusedId('2');
    expect(press(keynav, KeyboardKey.ArrowDown)).toBe(true);
    expect(keynav.focusedId).toBe('5');
    expect(press(keynav, KeyboardKey.PageUp)).toBe(true);
    expect(keynav.focusedId).toBe('2');
  });
});

describe('typeahead', () => {
  const FRUIT = ['apple', 'banana', 'blueberry', 'cherry'];
  const NAMES: Record<string, string> = {
    apple: 'Apple',
    banana: 'Banana',
    blueberry: 'Blueberry',
    cherry: 'Cherry',
  };
  const TIMEOUT_MS = 500;

  function createFruit(options: Partial<Parameters<typeof createKeynav>[0]> = {}) {
    const keynav = createKeynav({
      ids: FRUIT,
      typeaheadHandler: createTypeahead,
      ...options,
    });
    const elements = renderItems(FRUIT);
    Object.entries(elements).forEach(([id, element]) => {
      element.textContent = `  ${NAMES[id]}\n`;
      keynav.register(id, element);
    });
    return { keynav, elements };
  }

  function type(keynav: Keynav, key: string, init: KeyboardEventInit = {}) {
    return keynav.handleKeyDown(new KeyboardEvent('keydown', { key, ...init }));
  }

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('moves focus to the next item that starts with the typed character', () => {
    const { keynav, elements } = createFruit();
    keynav.setFocusedId('apple');
    expect(type(keynav, 'b')).toBe(true);
    expect(keynav.focusedId).toBe('banana');
    expect(document.activeElement).toBe(elements.banana);
  });

  it('reads item names from the trimmed text of the elements', () => {
    const { keynav } = createFruit();
    expect(type(keynav, 'c')).toBe(true);
    expect(keynav.focusedId).toBe('cherry');
  });

  it('prefers getItemText over the text of the element', () => {
    const { keynav } = createFruit({
      getItemText: (id) => (id === 'cherry' ? 'Zucchini' : NAMES[id]),
    });
    expect(type(keynav, 'c')).toBe(false);
    expect(type(keynav, 'z')).toBe(false);
    vi.advanceTimersByTime(TIMEOUT_MS);
    expect(type(keynav, 'z')).toBe(true);
    expect(keynav.focusedId).toBe('cherry');
  });

  it('builds a prefix, cycles on a repeated character, and wraps', () => {
    const { keynav } = createFruit();
    type(keynav, 'b');
    type(keynav, 'l');
    expect(keynav.focusedId).toBe('blueberry');
    vi.advanceTimersByTime(TIMEOUT_MS);
    type(keynav, 'b');
    expect(keynav.focusedId).toBe('banana');
    type(keynav, 'b');
    expect(keynav.focusedId).toBe('blueberry');
    type(keynav, 'b');
    expect(keynav.focusedId).toBe('banana');
  });

  it('returns false and keeps focus when nothing matches', () => {
    const { keynav } = createFruit();
    keynav.setFocusedId('apple');
    expect(type(keynav, 'z')).toBe(false);
    expect(keynav.focusedId).toBe('apple');
  });

  it('skips disabled items', () => {
    const { keynav } = createFruit({ disabledIds: ['banana'] });
    type(keynav, 'b');
    expect(keynav.focusedId).toBe('blueberry');
  });

  it('starts after the tab stop when nothing is focused yet', () => {
    const { keynav } = createFruit({ ids: ['banana', 'blueberry', 'cherry'] });
    expect(keynav.focusedId).toBeNull();
    type(keynav, 'b');
    expect(keynav.focusedId).toBe('blueberry');
  });

  it('starts after the focused item, which is where focus last moved', () => {
    const { keynav } = createFruit();
    keynav.setFocusedId('blueberry');
    type(keynav, 'b');
    expect(keynav.focusedId).toBe('banana');
  });

  it.each([{ ctrlKey: true }, { metaKey: true }, { altKey: true }])(
    'does nothing with %o held',
    (modifier) => {
      const { keynav } = createFruit();
      expect(type(keynav, 'b', modifier)).toBe(false);
      expect(keynav.focusedId).toBeNull();
      expect(vi.getTimerCount()).toBe(0);
    },
  );

  it('accepts Shift', () => {
    const { keynav } = createFruit();
    expect(type(keynav, 'B', { shiftKey: true })).toBe(true);
    expect(keynav.focusedId).toBe('banana');
  });

  it('leaves Space alone while nothing is typed', () => {
    const { keynav } = createFruit();
    expect(type(keynav, ' ')).toBe(false);
  });

  it('does not run when typeahead is false, and creates no timer', () => {
    const { keynav } = createFruit({ typeahead: false });
    expect(type(keynav, 'b')).toBe(false);
    expect(keynav.focusedId).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('uses the timeout from the typeahead option', () => {
    const { keynav } = createFruit({ typeahead: { timeoutMs: 1000 } });
    type(keynav, 'b');
    vi.advanceTimersByTime(TIMEOUT_MS + 100);
    type(keynav, 'l');
    expect(keynav.focusedId).toBe('blueberry');
  });

  it('uses the default timeout when typeahead is true', () => {
    const { keynav } = createFruit({ typeahead: true });
    type(keynav, 'b');
    vi.advanceTimersByTime(TIMEOUT_MS);
    type(keynav, 'l');
    expect(keynav.focusedId).toBe('banana');
  });

  it('turns on and off through setOptions', () => {
    const { keynav } = createFruit({ typeahead: false });
    keynav.setOptions({ typeahead: true });
    expect(type(keynav, 'c')).toBe(true);
    keynav.setOptions({ typeahead: false });
    expect(type(keynav, 'a')).toBe(false);
  });

  describe('without a typeaheadHandler', () => {
    it('has no typeahead, and creates no timer', () => {
      const { keynav } = createFruit({ typeaheadHandler: undefined });
      const setTimer = vi.spyOn(globalThis, 'setTimeout');
      expect(type(keynav, 'b')).toBe(false);
      expect(keynav.getTargetId(new KeyboardEvent('keydown', { key: 'c' }))).toBeNull();
      expect(keynav.focusedId).toBeNull();
      expect(setTimer).not.toHaveBeenCalled();
    });

    it('still navigates with the arrow keys', () => {
      const { keynav } = createFruit({ typeaheadHandler: undefined });
      expect(type(keynav, KeyboardKey.ArrowDown)).toBe(true);
      expect(keynav.focusedId).toBe('banana');
    });

    it('starts working once a handler is set, and stops when it is removed', () => {
      const { keynav } = createFruit({ typeaheadHandler: undefined });
      keynav.setOptions({ typeaheadHandler: createTypeahead });
      expect(type(keynav, 'c')).toBe(true);
      expect(keynav.focusedId).toBe('cherry');
      vi.advanceTimersByTime(TIMEOUT_MS);
      keynav.setOptions({ typeaheadHandler: undefined });
      expect(type(keynav, 'a')).toBe(false);
      expect(keynav.focusedId).toBe('cherry');
    });
  });

  describe('with a custom typeaheadHandler', () => {
    function fakeHandler(targetId: string | null = 'cherry') {
      const instance: Typeahead = {
        getTargetId: vi.fn(() => targetId),
        reset: vi.fn(),
        destroy: vi.fn(),
      };
      return { instance, handler: vi.fn(() => instance) };
    }

    it('asks it for the target with everything it needs to search', () => {
      const getItemText = (id: string) => NAMES[id];
      const { instance, handler } = fakeHandler();
      const { keynav, elements } = createFruit({
        typeaheadHandler: handler,
        getItemText,
        disabledIds: ['banana'],
        typeahead: { timeoutMs: 123 },
      });
      keynav.setFocusedId('apple');
      const event = new KeyboardEvent('keydown', { key: 'c' });

      expect(keynav.getTargetId(event)).toBe('cherry');

      expect(instance.getTargetId).toHaveBeenCalledTimes(1);
      const [receivedEvent, search] = vi.mocked(instance.getTargetId).mock.calls[0];
      expect(receivedEvent).toBe(event);
      expect(search).toMatchObject({
        ids: FRUIT,
        disabled: new Set(['banana']),
        currentId: 'apple',
        getItemText,
        timeoutMs: 123,
      });
      expect(search.getElement('cherry')).toBe(elements.cherry);
    });

    it('creates the instance when the first character is typed, and only once', () => {
      const { handler } = fakeHandler(null);
      const { keynav } = createFruit({ typeaheadHandler: handler });
      expect(handler).not.toHaveBeenCalled();
      type(keynav, KeyboardKey.ArrowDown);
      expect(handler).not.toHaveBeenCalled();
      type(keynav, 'c');
      type(keynav, 'h');
      expect(handler).toHaveBeenCalledTimes(1);
    });

    it('does not ask it when typeahead is false', () => {
      const { instance, handler } = fakeHandler();
      const { keynav } = createFruit({ typeaheadHandler: handler, typeahead: false });
      expect(type(keynav, 'c')).toBe(false);
      expect(handler).not.toHaveBeenCalled();
      expect(instance.getTargetId).not.toHaveBeenCalled();
    });

    it('destroys the old instance when the handler changes, and the current one on destroy', () => {
      const first = fakeHandler();
      const second = fakeHandler();
      const { keynav } = createFruit({ typeaheadHandler: first.handler });
      type(keynav, 'c');
      keynav.setOptions({ typeaheadHandler: second.handler });
      type(keynav, 'c');
      expect(first.instance.destroy).toHaveBeenCalledTimes(1);
      expect(second.handler).toHaveBeenCalledTimes(1);
      keynav.destroy();
      expect(second.instance.destroy).toHaveBeenCalledTimes(1);
      expect(first.instance.destroy).toHaveBeenCalledTimes(1);
    });

    it('destroys the instance when the handler is removed, so no timer is left running', () => {
      const { instance, handler } = fakeHandler();
      const { keynav } = createFruit({ typeaheadHandler: handler });
      type(keynav, 'c');
      keynav.setOptions({ typeaheadHandler: undefined });
      type(keynav, 'c');
      expect(instance.destroy).toHaveBeenCalledTimes(1);
      expect(instance.getTargetId).toHaveBeenCalledTimes(1);
    });

    it('keeps the instance, and its prefix, across option changes that keep the handler', () => {
      const { handler } = fakeHandler(null);
      const { keynav } = createFruit({ typeaheadHandler: handler });
      type(keynav, 'c');
      keynav.setOptions({ wrap: true });
      type(keynav, 'h');
      expect(handler).toHaveBeenCalledTimes(1);
    });

    it('does not create an instance after destroy', () => {
      const { handler } = fakeHandler();
      const { keynav } = createFruit({ typeaheadHandler: handler });
      keynav.destroy();
      expect(type(keynav, 'c')).toBe(false);
      expect(handler).not.toHaveBeenCalled();
    });
  });

  it('lets an arrow key win and does not touch the buffer', () => {
    const { keynav } = createFruit();
    type(keynav, 'b');
    type(keynav, KeyboardKey.ArrowDown);
    expect(keynav.focusedId).toBe('blueberry');
    type(keynav, 'l');
    expect(keynav.focusedId).toBe('blueberry');
  });

  it('types a character once when getTargetId and handleKeyDown see the same event', () => {
    const { keynav } = createFruit();
    const event = new KeyboardEvent('keydown', { key: 'b' });
    expect(keynav.getTargetId(event)).toBe('banana');
    expect(keynav.focusedId).toBeNull();
    expect(keynav.handleKeyDown(event)).toBe(true);
    expect(keynav.focusedId).toBe('banana');
    type(keynav, 'l');
    expect(keynav.focusedId).toBe('blueberry');
  });

  it('works in the grid and horizontal layouts', () => {
    const horizontal = createFruit({ layout: KeynavLayout.Horizontal });
    type(horizontal.keynav, 'c');
    expect(horizontal.keynav.focusedId).toBe('cherry');
    document.body.replaceChildren();
    const grid = createFruit({ layout: KeynavLayout.Grid, columns: 2 });
    type(grid.keynav, 'c');
    expect(grid.keynav.focusedId).toBe('cherry');
  });

  it('searches the new ids after they change', () => {
    const { keynav } = createFruit();
    keynav.setIds(['cherry', 'banana']);
    expect(type(keynav, 'a')).toBe(false);
    vi.advanceTimersByTime(TIMEOUT_MS);
    expect(type(keynav, 'b')).toBe(true);
    expect(keynav.focusedId).toBe('banana');
  });

  it('clears its timer on destroy and ignores later characters', () => {
    const { keynav } = createFruit();
    const setTimer = vi.spyOn(globalThis, 'setTimeout');
    const clearTimer = vi.spyOn(globalThis, 'clearTimeout');
    type(keynav, 'b');
    expect(setTimer).toHaveBeenCalledTimes(1);
    const typeaheadTimer = setTimer.mock.results[0].value;

    keynav.destroy();

    expect(clearTimer).toHaveBeenCalledWith(typeaheadTimer);
    expect(type(keynav, 'c')).toBe(false);
    expect(setTimer).toHaveBeenCalledTimes(1);
  });
});

describe('selection', () => {
  const ITEMS = ['a', 'b', 'c', 'd', 'e'];

  function createItems(options: Partial<Parameters<typeof createKeynav>[0]> = {}) {
    const onSelectedIdsChange = vi.fn();
    const keynav = createKeynav({
      ids: ITEMS,
      selection: KeynavSelection.Multiple,
      selectionHandler: createSelection,
      onSelectedIdsChange,
      ...options,
    });
    const elements = renderItems(ITEMS);
    Object.entries(elements).forEach(([id, element]) => keynav.register(id, element));
    return { keynav, elements, onSelectedIdsChange };
  }

  describe('the initial selection', () => {
    it('is empty by default', () => {
      expect(createItems().keynav.selectedIds).toEqual([]);
    });

    it('is defaultSelectedIds, without calling onSelectedIdsChange', () => {
      const { keynav, onSelectedIdsChange } = createItems({
        defaultSelectedIds: ['b', 'd'],
      });
      expect(keynav.selectedIds).toEqual(['b', 'd']);
      expect(onSelectedIdsChange).not.toHaveBeenCalled();
    });

    it('drops unknown ids, keeps one id in single mode and none for selection none', () => {
      const defaultSelectedIds = ['x', 'c', 'b'];
      expect(createItems({ defaultSelectedIds }).keynav.selectedIds).toEqual([
        'c',
        'b',
      ]);
      expect(
        createItems({ defaultSelectedIds, selection: KeynavSelection.Single }).keynav
          .selectedIds,
      ).toEqual(['c']);
      expect(
        createItems({ defaultSelectedIds, selection: KeynavSelection.None }).keynav
          .selectedIds,
      ).toEqual([]);
    });

    it('is selectedIds when the selection is controlled', () => {
      const { keynav, onSelectedIdsChange } = createItems({
        selectedIds: ['c'],
        defaultSelectedIds: ['a'],
      });
      expect(keynav.selectedIds).toEqual(['c']);
      expect(onSelectedIdsChange).not.toHaveBeenCalled();
    });
  });

  describe('without a selectionHandler', () => {
    function createPlain(options: Partial<Parameters<typeof createKeynav>[0]> = {}) {
      const onSelectedIdsChange = vi.fn();
      const keynav = createKeynav({
        ids: ITEMS,
        selection: KeynavSelection.Multiple,
        onSelectedIdsChange,
        ...options,
      });
      return { keynav, onSelectedIdsChange };
    }

    it('has no selection, even when selectedIds or defaultSelectedIds are passed', () => {
      expect(createPlain({ defaultSelectedIds: ['a'] }).keynav.selectedIds).toEqual([]);
      expect(createPlain({ selectedIds: ['a'] }).keynav.selectedIds).toEqual([]);
    });

    it('does nothing for select, selectAll and clearSelection and calls no callback', () => {
      const { keynav, onSelectedIdsChange } = createPlain();
      const listener = vi.fn();
      keynav.subscribe(listener);
      keynav.select('b');
      keynav.selectAll();
      keynav.clearSelection();
      expect(keynav.selectedIds).toEqual([]);
      expect(onSelectedIdsChange).not.toHaveBeenCalled();
      expect(listener).not.toHaveBeenCalled();
    });

    it('keeps the same empty array', () => {
      const { keynav } = createPlain();
      expect(keynav.selectedIds).toBe(keynav.selectedIds);
    });

    it('does not select when focus moves, whatever selectionFollowsFocus says', () => {
      const { keynav, onSelectedIdsChange } = createPlain({
        selection: KeynavSelection.Single,
        selectionFollowsFocus: true,
      });
      keynav.setFocusedId('b');
      press(keynav, KeyboardKey.ArrowDown);
      expect(keynav.selectedIds).toEqual([]);
      expect(onSelectedIdsChange).not.toHaveBeenCalled();
    });

    it('does not fail when the ids or options change', () => {
      const { keynav, onSelectedIdsChange } = createPlain();
      keynav.setIds(['a', 'b']);
      keynav.setOptions({ selection: KeynavSelection.None, selectedIds: ['a'] });
      expect(keynav.selectedIds).toEqual([]);
      expect(onSelectedIdsChange).not.toHaveBeenCalled();
    });
  });

  describe('the selectionHandler', () => {
    it('is called once with the initial ids, when the controller is created', () => {
      const handler = vi.fn(createSelection);
      const keynav = createKeynav({
        ids: ITEMS,
        selection: KeynavSelection.Multiple,
        defaultSelectedIds: ['b'],
        selectionHandler: handler,
      });
      keynav.select('c');
      keynav.setIds(ITEMS);
      expect(handler).toHaveBeenCalledExactlyOnceWith(['b']);
    });

    it('is called with the controlled selectedIds first', () => {
      const handler = vi.fn(createSelection);
      createKeynav({
        ids: ITEMS,
        selection: KeynavSelection.Multiple,
        selectedIds: ['d'],
        defaultSelectedIds: ['b'],
        selectionHandler: handler,
      });
      expect(handler).toHaveBeenCalledExactlyOnceWith(['d']);
    });

    it('carries the current selection over to a new handler', () => {
      const { keynav } = createItems({ defaultSelectedIds: ['b', 'c'] });
      const next = vi.fn(createSelection);
      keynav.select('d', SelectMode.Toggle);
      keynav.setOptions({ selectionHandler: next });
      expect(next).toHaveBeenCalledExactlyOnceWith(['b', 'c', 'd']);
      expect(keynav.selectedIds).toEqual(['b', 'c', 'd']);
      keynav.select('e', SelectMode.Toggle);
      expect(keynav.selectedIds).toEqual(['b', 'c', 'd', 'e']);
    });

    it('does not make a new selection when the same handler is passed again', () => {
      const handler = vi.fn(createSelection);
      const { keynav } = createItems({ selectionHandler: handler });
      keynav.setOptions({ selectionHandler: handler });
      expect(handler).toHaveBeenCalledTimes(1);
    });

    it('drops the selection when the handler is removed', () => {
      const { keynav, onSelectedIdsChange } = createItems({
        defaultSelectedIds: ['b'],
      });
      const listener = vi.fn();
      keynav.subscribe(listener);
      keynav.setOptions({ selectionHandler: undefined });
      expect(listener).toHaveBeenCalledTimes(1);
      expect(keynav.selectedIds).toEqual([]);
      keynav.select('c');
      expect(keynav.selectedIds).toEqual([]);
      expect(onSelectedIdsChange).not.toHaveBeenCalled();
    });
  });

  describe('select', () => {
    it('replaces by default and sets the anchor', () => {
      const { keynav, onSelectedIdsChange } = createItems({
        defaultSelectedIds: ['a'],
      });
      keynav.select('c');
      expect(keynav.selectedIds).toEqual(['c']);
      expect(onSelectedIdsChange).toHaveBeenCalledExactlyOnceWith(['c']);
    });

    it('selects a range: b replace then d range gives b, c, d', () => {
      const { keynav, onSelectedIdsChange } = createItems();
      keynav.select('b', SelectMode.Replace);
      keynav.select('d', SelectMode.Range);
      expect(keynav.selectedIds).toEqual(['b', 'c', 'd']);
      expect(onSelectedIdsChange).toHaveBeenLastCalledWith(['b', 'c', 'd']);
    });

    it('toggles an id off and moves the anchor to it', () => {
      const { keynav } = createItems();
      keynav.select('b', SelectMode.Replace);
      keynav.select('d', SelectMode.Range);
      keynav.select('c', SelectMode.Toggle);
      expect(keynav.selectedIds).toEqual(['b', 'd']);
      keynav.select('e', SelectMode.Range);
      expect(keynav.selectedIds).toEqual(['c', 'd', 'e']);
    });

    it('does not call onSelectedIdsChange or notify when nothing changes', () => {
      const { keynav, onSelectedIdsChange } = createItems({
        defaultSelectedIds: ['b'],
      });
      const listener = vi.fn();
      keynav.subscribe(listener);
      keynav.select('b', SelectMode.Replace);
      keynav.select('x');
      expect(onSelectedIdsChange).not.toHaveBeenCalled();
      expect(listener).not.toHaveBeenCalled();
    });

    it('notifies subscribers once when the selection changes', () => {
      const { keynav } = createItems();
      const listener = vi.fn();
      keynav.subscribe(listener);
      keynav.select('b');
      expect(listener).toHaveBeenCalledTimes(1);
    });

    it('never selects a disabled id, by select, range or selectAll', () => {
      const { keynav } = createItems({ disabledIds: ['c'] });
      keynav.select('c');
      expect(keynav.selectedIds).toEqual([]);
      keynav.select('a');
      keynav.select('e', SelectMode.Range);
      expect(keynav.selectedIds).toEqual(['a', 'b', 'd', 'e']);
      keynav.selectAll();
      expect(keynav.selectedIds).toEqual(['a', 'b', 'd', 'e']);
    });

    it('holds one id in single mode, whatever the mode', () => {
      const { keynav } = createItems({ selection: KeynavSelection.Single });
      keynav.select('a');
      keynav.select('c', SelectMode.Range);
      expect(keynav.selectedIds).toEqual(['c']);
      keynav.select('d', SelectMode.Toggle);
      expect(keynav.selectedIds).toEqual(['d']);
      keynav.select('d', SelectMode.Toggle);
      expect(keynav.selectedIds).toEqual([]);
    });

    it('does nothing when selection is none', () => {
      const { keynav, onSelectedIdsChange } = createItems({
        selection: KeynavSelection.None,
      });
      keynav.select('b');
      keynav.selectAll();
      keynav.clearSelection();
      expect(keynav.selectedIds).toEqual([]);
      expect(onSelectedIdsChange).not.toHaveBeenCalled();
    });

    it('does nothing when selection is not set, since the default is none', () => {
      const keynav = createKeynav({ ids: ITEMS });
      keynav.select('b');
      expect(keynav.selectedIds).toEqual([]);
    });

    it('does not move focus', () => {
      const { keynav, elements } = createItems();
      const focus = vi.spyOn(elements.c, 'focus');
      keynav.select('c');
      expect(keynav.focusedId).toBeNull();
      expect(focus).not.toHaveBeenCalled();
    });
  });

  describe('selectAll and clearSelection', () => {
    it('selects every enabled id in multiple mode', () => {
      const { keynav, onSelectedIdsChange } = createItems({ disabledIds: ['b'] });
      keynav.selectAll();
      expect(keynav.selectedIds).toEqual(['a', 'c', 'd', 'e']);
      expect(onSelectedIdsChange).toHaveBeenCalledExactlyOnceWith(['a', 'c', 'd', 'e']);
    });

    it('does nothing in single mode', () => {
      const { keynav } = createItems({ selection: KeynavSelection.Single });
      keynav.selectAll();
      expect(keynav.selectedIds).toEqual([]);
    });

    it('clears the selection and the anchor', () => {
      const { keynav, onSelectedIdsChange } = createItems();
      keynav.select('b');
      keynav.clearSelection();
      expect(keynav.selectedIds).toEqual([]);
      expect(onSelectedIdsChange).toHaveBeenLastCalledWith([]);
      keynav.select('d', SelectMode.Range);
      expect(keynav.selectedIds).toEqual(['d']);
    });

    it('does not call onSelectedIdsChange when there is nothing to clear', () => {
      const { keynav, onSelectedIdsChange } = createItems();
      keynav.clearSelection();
      expect(onSelectedIdsChange).not.toHaveBeenCalled();
    });
  });

  describe('selection follows focus', () => {
    it('is on by default in single mode, for setFocusedId and the arrow keys', () => {
      const { keynav, onSelectedIdsChange } = createItems({
        selection: KeynavSelection.Single,
      });
      keynav.setFocusedId('b');
      expect(keynav.selectedIds).toEqual(['b']);
      press(keynav, KeyboardKey.ArrowDown);
      expect(keynav.focusedId).toBe('c');
      expect(keynav.selectedIds).toEqual(['c']);
      expect(onSelectedIdsChange).toHaveBeenLastCalledWith(['c']);
    });

    it('is off by default in multiple mode: focus moves, selection stays', () => {
      // In the toggle model an arrow key only moves focus; the replace model keys are in "selection keys".
      const { keynav } = createItems({
        defaultSelectedIds: ['a'],
        selectionModel: SelectionModel.Toggle,
      });
      keynav.setFocusedId('c');
      press(keynav, KeyboardKey.ArrowDown);
      expect(keynav.selectedIds).toEqual(['a']);
    });

    it('can be turned off in single mode', () => {
      const { keynav } = createItems({
        selection: KeynavSelection.Single,
        selectionFollowsFocus: false,
      });
      keynav.setFocusedId('b');
      expect(keynav.selectedIds).toEqual([]);
    });

    it('can be turned on in multiple mode, where it replaces the selection', () => {
      const { keynav } = createItems({
        selectionFollowsFocus: true,
        defaultSelectedIds: ['a', 'b'],
      });
      keynav.setFocusedId('d');
      expect(keynav.selectedIds).toEqual(['d']);
    });

    it('selects nothing when selection is none, and not a disabled id', () => {
      const none = createItems({
        selection: KeynavSelection.None,
        selectionFollowsFocus: true,
      });
      none.keynav.setFocusedId('b');
      expect(none.keynav.selectedIds).toEqual([]);
      const disabled = createItems({ selection: KeynavSelection.Single });
      disabled.keynav.setFocusedId('a');
      disabled.keynav.setOptions({ disabledIds: ['b'] });
      disabled.keynav.setFocusedId('b');
      expect(disabled.keynav.selectedIds).toEqual(['a']);
    });

    it('does not select when ids change moves the focused id off a removed item', () => {
      const { keynav } = createItems({ selection: KeynavSelection.Single });
      keynav.setFocusedId('c');
      keynav.setIds(['a', 'b', 'd']);
      expect(keynav.focusedId).toBe('d');
      expect(keynav.selectedIds).toEqual([]);
    });

    it('also follows the focus in a grid', () => {
      const { keynav } = createGrid({
        selection: KeynavSelection.Single,
        selectionHandler: createSelection,
      });
      keynav.setFocusedId('1');
      press(keynav, KeyboardKey.ArrowRight);
      expect(keynav.selectedIds).toEqual(['2']);
    });
  });

  describe('controlled selection', () => {
    it('does not change until the parent passes new selectedIds', () => {
      const { keynav, onSelectedIdsChange } = createItems({ selectedIds: ['a'] });
      const listener = vi.fn();
      keynav.subscribe(listener);
      keynav.select('c');
      expect(onSelectedIdsChange).toHaveBeenCalledExactlyOnceWith(['c']);
      expect(keynav.selectedIds).toEqual(['a']);
      expect(listener).not.toHaveBeenCalled();

      keynav.setOptions({ selectedIds: ['c'] });
      expect(keynav.selectedIds).toEqual(['c']);
      expect(listener).toHaveBeenCalledTimes(1);
      expect(onSelectedIdsChange).toHaveBeenCalledTimes(1);
    });

    it('keeps the anchor at once, so a range works before the parent answers', () => {
      const { keynav, onSelectedIdsChange } = createItems({ selectedIds: [] });
      keynav.select('b', SelectMode.Replace);
      keynav.select('d', SelectMode.Range);
      expect(onSelectedIdsChange).toHaveBeenNthCalledWith(1, ['b']);
      expect(onSelectedIdsChange).toHaveBeenNthCalledWith(2, ['b', 'c', 'd']);
      expect(keynav.selectedIds).toEqual([]);
    });

    it('proposes selectAll and clearSelection through the callback only', () => {
      const { keynav, onSelectedIdsChange } = createItems({ selectedIds: ['b'] });
      keynav.selectAll();
      expect(onSelectedIdsChange).toHaveBeenLastCalledWith(['a', 'b', 'c', 'd', 'e']);
      keynav.clearSelection();
      expect(onSelectedIdsChange).toHaveBeenLastCalledWith([]);
      expect(keynav.selectedIds).toEqual(['b']);
    });

    it('asks the parent when selection follows focus, and moves focus anyway', () => {
      const { keynav, onSelectedIdsChange } = createItems({
        selection: KeynavSelection.Single,
        selectedIds: [],
      });
      keynav.setFocusedId('b');
      expect(keynav.focusedId).toBe('b');
      expect(onSelectedIdsChange).toHaveBeenCalledExactlyOnceWith(['b']);
      expect(keynav.selectedIds).toEqual([]);
    });

    it('does not call the callback when the proposal equals the parent value', () => {
      const { keynav, onSelectedIdsChange } = createItems({ selectedIds: ['b'] });
      keynav.select('b');
      expect(onSelectedIdsChange).not.toHaveBeenCalled();
    });

    it('does not call the callback when the parent value is passed again', () => {
      const { keynav, onSelectedIdsChange } = createItems({ selectedIds: ['c', 'a'] });
      keynav.setOptions({ selectedIds: ['c', 'a'] });
      keynav.setOptions({ wrap: true });
      expect(keynav.selectedIds).toEqual(['c', 'a']);
      expect(onSelectedIdsChange).not.toHaveBeenCalled();
    });

    it('goes back to uncontrolled when selectedIds is no longer passed', () => {
      const { keynav } = createItems({ selectedIds: ['a'] });
      keynav.setOptions({ selectedIds: undefined });
      keynav.select('c');
      expect(keynav.selectedIds).toEqual(['c']);
    });
  });

  describe('when the ids or the options change', () => {
    it('drops removed ids from the selection and calls onSelectedIdsChange', () => {
      const { keynav, onSelectedIdsChange } = createItems({
        defaultSelectedIds: ['b', 'd'],
      });
      keynav.setIds(['a', 'b', 'c']);
      expect(keynav.selectedIds).toEqual(['b']);
      expect(onSelectedIdsChange).toHaveBeenCalledExactlyOnceWith(['b']);
    });

    it('resets an anchor that no longer exists, so a range starts from the id', () => {
      const { keynav } = createItems();
      keynav.select('d');
      keynav.setIds(['a', 'b', 'c', 'e']);
      keynav.select('b', SelectMode.Range);
      expect(keynav.selectedIds).toEqual(['b']);
    });

    it('keeps an anchor that still exists', () => {
      const { keynav } = createItems();
      keynav.select('b');
      keynav.setIds(['a', 'b', 'c', 'e']);
      keynav.select('e', SelectMode.Range);
      expect(keynav.selectedIds).toEqual(['b', 'c', 'e']);
    });

    it('asks the parent to drop removed ids when the selection is controlled', () => {
      const { keynav, onSelectedIdsChange } = createItems({ selectedIds: ['b', 'd'] });
      keynav.setIds(['a', 'b', 'c']);
      expect(onSelectedIdsChange).toHaveBeenCalledExactlyOnceWith(['b']);
      expect(keynav.selectedIds).toEqual(['b', 'd']);
    });

    it('does not call onSelectedIdsChange when no selected id is removed', () => {
      const { keynav, onSelectedIdsChange } = createItems({
        defaultSelectedIds: ['a'],
      });
      keynav.setIds(['a', 'c']);
      expect(onSelectedIdsChange).not.toHaveBeenCalled();
    });

    it('keeps a selected id that becomes disabled', () => {
      const { keynav } = createItems({ defaultSelectedIds: ['b'] });
      keynav.setOptions({ disabledIds: ['b'] });
      expect(keynav.selectedIds).toEqual(['b']);
    });

    it('trims the selection when the mode becomes single, and empties it for none', () => {
      const { keynav, onSelectedIdsChange } = createItems({
        defaultSelectedIds: ['b', 'd'],
      });
      keynav.setOptions({ selection: KeynavSelection.Single });
      expect(keynav.selectedIds).toEqual(['b']);
      expect(onSelectedIdsChange).toHaveBeenLastCalledWith(['b']);
      keynav.setOptions({ selection: KeynavSelection.None });
      expect(keynav.selectedIds).toEqual([]);
      expect(onSelectedIdsChange).toHaveBeenLastCalledWith([]);
    });

    it('ignores a new defaultSelectedIds after creation', () => {
      const { keynav } = createItems({ defaultSelectedIds: ['a'] });
      keynav.setOptions({ defaultSelectedIds: ['d'] });
      expect(keynav.selectedIds).toEqual(['a']);
    });

    it('calls the latest onSelectedIdsChange', () => {
      const { keynav, onSelectedIdsChange } = createItems();
      const latest = vi.fn();
      keynav.setOptions({ onSelectedIdsChange: latest });
      keynav.select('b');
      expect(latest).toHaveBeenCalledExactlyOnceWith(['b']);
      expect(onSelectedIdsChange).not.toHaveBeenCalled();
    });
  });

  describe('selectedIds', () => {
    it('is the same array until the selection changes', () => {
      const { keynav } = createItems({ defaultSelectedIds: ['a'] });
      const first = keynav.selectedIds;
      keynav.setOptions({ wrap: true });
      keynav.select('a');
      expect(keynav.selectedIds).toBe(first);
      keynav.select('b');
      expect(keynav.selectedIds).not.toBe(first);
    });
  });

  describe('after destroy', () => {
    it('does nothing, keeps the last selection and calls nothing', () => {
      const { keynav, onSelectedIdsChange } = createItems({
        defaultSelectedIds: ['a'],
      });
      keynav.destroy();
      keynav.select('b');
      keynav.selectAll();
      keynav.clearSelection();
      keynav.setIds(['b']);
      expect(keynav.selectedIds).toEqual(['a']);
      expect(onSelectedIdsChange).not.toHaveBeenCalled();
    });
  });
});

describe('selection keys', () => {
  const ITEMS = ['a', 'b', 'c', 'd', 'e'];
  const PLATFORMS = [
    {
      name: 'macOS',
      platform: 'MacIntel',
      command: { metaKey: true },
      other: { ctrlKey: true },
    },
    {
      name: 'Windows',
      platform: 'Win32',
      command: { ctrlKey: true },
      other: { metaKey: true },
    },
  ];

  function createList(options: Partial<Parameters<typeof createKeynav>[0]> = {}) {
    const onSelectedIdsChange = vi.fn();
    const keynav = createKeynav({
      ids: ITEMS,
      selection: KeynavSelection.Multiple,
      selectionHandler: createSelection,
      onSelectedIdsChange,
      ...options,
    });
    const elements = renderItems(ITEMS);
    Object.entries(elements).forEach(([id, element]) => keynav.register(id, element));
    return { keynav, elements, onSelectedIdsChange };
  }

  function key(keynav: Keynav, name: string, init: KeyboardEventInit = {}) {
    return keynav.handleKeyDown(
      new KeyboardEvent('keydown', {
        key: name,
        code: name === ' ' ? KeyboardKey.Space : name,
        ...init,
      }),
    );
  }

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe.each(PLATFORMS)('on $name', ({ platform, command, other }) => {
    beforeEach(() => {
      vi.stubGlobal('navigator', { platform });
    });

    it('walks the acceptance example: Shift+Down twice, Ctrl+Down, Ctrl+Space', () => {
      const { keynav } = createList();
      keynav.select('a');
      keynav.setFocusedId('a');
      key(keynav, KeyboardKey.ArrowDown, { shiftKey: true });
      key(keynav, KeyboardKey.ArrowDown, { shiftKey: true });
      expect(keynav.selectedIds).toEqual(['a', 'b', 'c']);
      key(keynav, KeyboardKey.ArrowDown, command);
      expect(keynav.focusedId).toBe('d');
      expect(keynav.selectedIds).toEqual(['a', 'b', 'c']);
      expect(key(keynav, ' ', command)).toBe(true);
      expect(keynav.selectedIds).toEqual(['a', 'b', 'c', 'd']);
    });

    it('starts a Shift range at the focused item when nothing was selected by a gesture', () => {
      const { keynav } = createList({ defaultSelectedIds: ['b'] });
      keynav.setFocusedId('b');
      key(keynav, KeyboardKey.ArrowDown, { shiftKey: true });
      expect(keynav.selectedIds).toEqual(['b', 'c']);
    });

    it('starts a Shift range at the tab stop when nothing is focused', () => {
      const { keynav } = createList();
      key(keynav, KeyboardKey.ArrowDown, { shiftKey: true });
      expect(keynav.selectedIds).toEqual(['a', 'b']);
      expect(keynav.focusedId).toBe('b');
    });

    it('replaces the selection with the focused item on a plain move, after a range too', () => {
      const { keynav, onSelectedIdsChange } = createList();
      keynav.select('a');
      keynav.setFocusedId('a');
      key(keynav, KeyboardKey.ArrowDown, { shiftKey: true });
      key(keynav, KeyboardKey.ArrowDown);
      expect(keynav.selectedIds).toEqual(['c']);
      expect(onSelectedIdsChange).toHaveBeenLastCalledWith(['c']);
    });

    it.each([
      [KeyboardKey.Home, 'a'],
      [KeyboardKey.End, 'e'],
    ])('replaces the selection with the target on %s', (home, target) => {
      const { keynav } = createList({ defaultSelectedIds: ['b', 'c'] });
      keynav.setFocusedId('c');
      key(keynav, home);
      expect(keynav.focusedId).toBe(target);
      expect(keynav.selectedIds).toEqual([target]);
    });

    it('selects to the edge with Shift+End and back past the anchor with Shift+Home', () => {
      const { keynav } = createList();
      keynav.select('c');
      keynav.setFocusedId('c');
      key(keynav, KeyboardKey.End, { shiftKey: true });
      expect(keynav.selectedIds).toEqual(['c', 'd', 'e']);
      key(keynav, KeyboardKey.Home, { shiftKey: true });
      expect(keynav.selectedIds).toEqual(['a', 'b', 'c']);
    });

    it('selects all enabled items with the select-all key and handles it', () => {
      const { keynav, onSelectedIdsChange } = createList({ disabledIds: ['c'] });
      expect(key(keynav, 'a', command)).toBe(true);
      expect(keynav.selectedIds).toEqual(['a', 'b', 'd', 'e']);
      expect(onSelectedIdsChange).toHaveBeenCalledExactlyOnceWith(['a', 'b', 'd', 'e']);
      expect(key(keynav, 'a', command)).toBe(true);
      expect(onSelectedIdsChange).toHaveBeenCalledTimes(1);
    });

    it('does not handle select all for the modifier of the other platform', () => {
      const { keynav } = createList();
      expect(key(keynav, 'a', other)).toBe(false);
      expect(keynav.selectedIds).toEqual([]);
    });

    it('toggles the focused item with Shift+Space and with the toggle modifier', () => {
      const { keynav } = createList();
      keynav.setFocusedId('b');
      expect(key(keynav, ' ', { shiftKey: true })).toBe(true);
      expect(keynav.selectedIds).toEqual(['b']);
      expect(key(keynav, ' ', command)).toBe(true);
      expect(keynav.selectedIds).toEqual([]);
    });

    it('toggles the tab stop when nothing is focused', () => {
      const { keynav } = createList();
      key(keynav, ' ', { shiftKey: true });
      expect(keynav.selectedIds).toEqual(['a']);
    });

    it('makes the toggled item the anchor for the next Shift range', () => {
      const { keynav } = createList();
      keynav.setFocusedId('c');
      key(keynav, ' ', command);
      key(keynav, KeyboardKey.ArrowDown, { shiftKey: true });
      expect(keynav.selectedIds).toEqual(['c', 'd']);
    });

    it('does not handle plain Space, Alt+Space or the other modifier', () => {
      const { keynav } = createList();
      expect(key(keynav, ' ')).toBe(false);
      expect(key(keynav, ' ', { ...command, altKey: true })).toBe(false);
      expect(key(keynav, ' ', other)).toBe(false);
      expect(keynav.selectedIds).toEqual([]);
    });

    it('toggles on Shift+Space before typeahead can read it as a typed space', () => {
      const { keynav } = createList({
        typeaheadHandler: createTypeahead,
        getItemText: (id) => id,
      });
      key(keynav, 'b');
      expect(keynav.focusedId).toBe('b');
      expect(keynav.selectedIds).toEqual(['b']);
      expect(key(keynav, ' ', { shiftKey: true })).toBe(true);
      expect(keynav.selectedIds).toEqual([]);
      expect(keynav.focusedId).toBe('b');
    });

    it('replaces the selection with the item typeahead moves to', () => {
      const { keynav } = createList({
        typeaheadHandler: createTypeahead,
        getItemText: (id) => id,
        defaultSelectedIds: ['a', 'c'],
      });
      key(keynav, 'd');
      expect(keynav.selectedIds).toEqual(['d']);
    });

    it('moves focus on Ctrl+Arrow and does not change focus for select all or Space', () => {
      const { keynav } = createList();
      keynav.setFocusedId('b');
      key(keynav, 'a', command);
      key(keynav, ' ', command);
      expect(keynav.focusedId).toBe('b');
    });
  });

  describe('where it does not apply', () => {
    beforeEach(() => {
      vi.stubGlobal('navigator', { platform: 'Win32' });
    });

    it('leaves single selection to selectionFollowsFocus', () => {
      const { keynav } = createList({ selection: KeynavSelection.Single });
      keynav.setFocusedId('a');
      key(keynav, KeyboardKey.ArrowDown, { shiftKey: true });
      expect(keynav.selectedIds).toEqual(['b']);
      expect(key(keynav, 'a', { ctrlKey: true })).toBe(false);
      expect(key(keynav, ' ', { shiftKey: true })).toBe(false);
    });

    it('does nothing for selection none', () => {
      const { keynav, onSelectedIdsChange } = createList({
        selection: KeynavSelection.None,
      });
      key(keynav, KeyboardKey.ArrowDown, { shiftKey: true });
      expect(key(keynav, 'a', { ctrlKey: true })).toBe(false);
      expect(keynav.selectedIds).toEqual([]);
      expect(onSelectedIdsChange).not.toHaveBeenCalled();
    });

    it('does not handle select all in the toggle model', () => {
      const { keynav } = createList({ selectionModel: SelectionModel.Toggle });
      expect(key(keynav, 'a', { ctrlKey: true })).toBe(false);
      expect(keynav.selectedIds).toEqual([]);
    });

    it('does nothing without a selectionHandler', () => {
      const { keynav } = createList({ selectionHandler: undefined });
      key(keynav, KeyboardKey.ArrowDown, { shiftKey: true });
      expect(key(keynav, 'a', { ctrlKey: true })).toBe(false);
      expect(keynav.selectedIds).toEqual([]);
    });

    it('does nothing after destroy', () => {
      vi.stubGlobal('navigator', { platform: 'Win32' });
      const { keynav } = createList({ defaultSelectedIds: ['a'] });
      keynav.destroy();
      expect(key(keynav, 'a', { ctrlKey: true })).toBe(false);
      expect(
        keynav.handleSelectionKey(
          new KeyboardEvent('keydown', { key: 'a', ctrlKey: true }),
        ),
      ).toBe(false);
      expect(keynav.selectedIds).toEqual(['a']);
    });

    it('does not handle a key that is not a selection or movement key', () => {
      const { keynav } = createList();
      expect(key(keynav, 'Enter', { shiftKey: true })).toBe(false);
      expect(keynav.selectedIds).toEqual([]);
    });

    it('does not select when focus moves without a key, in multiple replace mode', () => {
      const { keynav } = createList({ defaultSelectedIds: ['a'] });
      keynav.setFocusedId('c');
      expect(keynav.selectedIds).toEqual(['a']);
    });
  });

  describe('the toggle model', () => {
    function createToggleList(
      options: Partial<Parameters<typeof createKeynav>[0]> = {},
    ) {
      return createList({ selectionModel: SelectionModel.Toggle, ...options });
    }

    beforeEach(() => {
      vi.stubGlobal('navigator', { platform: 'Win32' });
    });

    it('moves focus without changing the selection on plain and Ctrl arrows', () => {
      const { keynav, onSelectedIdsChange } = createToggleList({
        defaultSelectedIds: ['a'],
      });
      keynav.setFocusedId('a');
      key(keynav, KeyboardKey.ArrowDown);
      key(keynav, KeyboardKey.ArrowDown, { ctrlKey: true });
      expect(keynav.focusedId).toBe('c');
      expect(keynav.selectedIds).toEqual(['a']);
      expect(onSelectedIdsChange).not.toHaveBeenCalled();
    });

    it('adds the focused item on Space and removes it on Space again', () => {
      const { keynav } = createToggleList();
      keynav.setFocusedId('b');
      expect(key(keynav, ' ')).toBe(true);
      expect(keynav.selectedIds).toEqual(['b']);
      key(keynav, KeyboardKey.ArrowDown);
      key(keynav, ' ');
      expect(keynav.selectedIds).toEqual(['b', 'c']);
      key(keynav, ' ');
      expect(keynav.selectedIds).toEqual(['b']);
    });

    it('extends a range with Shift+Arrow and Shift+Space', () => {
      const { keynav } = createToggleList();
      keynav.setFocusedId('b');
      key(keynav, ' ');
      key(keynav, KeyboardKey.ArrowDown, { shiftKey: true });
      expect(keynav.selectedIds).toEqual(['b', 'c']);
      key(keynav, KeyboardKey.ArrowDown, { ctrlKey: true });
      key(keynav, KeyboardKey.ArrowDown, { ctrlKey: true });
      expect(keynav.focusedId).toBe('e');
      key(keynav, ' ', { shiftKey: true });
      expect(keynav.selectedIds).toEqual(['b', 'c', 'd', 'e']);
    });

    it('does not let typeahead take Space, so Space always toggles', () => {
      const { keynav } = createToggleList({
        typeaheadHandler: createTypeahead,
        getItemText: (id) => id,
      });
      key(keynav, 'b');
      expect(key(keynav, ' ')).toBe(true);
      expect(keynav.selectedIds).toEqual(['b']);
    });

    it('does not select with typeahead moves', () => {
      const { keynav } = createToggleList({
        typeaheadHandler: createTypeahead,
        getItemText: (id) => id,
      });
      key(keynav, 'c');
      expect(keynav.focusedId).toBe('c');
      expect(keynav.selectedIds).toEqual([]);
    });

    it('lets selectionFollowsFocus still select on focus moves when it is on', () => {
      const { keynav } = createToggleList({ selectionFollowsFocus: true });
      key(keynav, KeyboardKey.ArrowDown);
      expect(keynav.selectedIds).toEqual(['b']);
    });
  });

  describe('with selectionFollowsFocus on in multiple mode', () => {
    it('lets the keys decide for key presses, and follows focus for setFocusedId', () => {
      const { keynav } = createList({ selectionFollowsFocus: true });
      keynav.select('a');
      keynav.setFocusedId('a');
      key(keynav, KeyboardKey.ArrowDown, { shiftKey: true });
      expect(keynav.selectedIds).toEqual(['a', 'b']);
      keynav.setFocusedId('d');
      expect(keynav.selectedIds).toEqual(['d']);
    });
  });

  describe('a controlled selection', () => {
    it('only asks the parent through onSelectedIdsChange, and keeps the anchor', () => {
      const { keynav, onSelectedIdsChange } = createList({ selectedIds: [] });
      keynav.setFocusedId('b');
      key(keynav, KeyboardKey.ArrowDown);
      expect(onSelectedIdsChange).toHaveBeenLastCalledWith(['c']);
      key(keynav, KeyboardKey.ArrowDown, { shiftKey: true });
      expect(onSelectedIdsChange).toHaveBeenLastCalledWith(['c', 'd']);
      expect(keynav.selectedIds).toEqual([]);
    });
  });

  describe('handleSelectionKey', () => {
    it('applies the selection of a move without moving focus, for a host that owns focus', () => {
      const { keynav, onSelectedIdsChange } = createList();
      keynav.setFocusedId('a');
      const event = new KeyboardEvent('keydown', { key: 'ArrowDown', shiftKey: true });
      expect(keynav.handleSelectionKey(event, 'b')).toBe(true);
      expect(keynav.selectedIds).toEqual(['a', 'b']);
      expect(keynav.focusedId).toBe('a');
      expect(onSelectedIdsChange).toHaveBeenCalledExactlyOnceWith(['a', 'b']);
    });

    it('handles keys that do not move focus when no target is passed', () => {
      vi.stubGlobal('navigator', { platform: 'Win32' });
      const { keynav } = createList();
      const event = new KeyboardEvent('keydown', { key: 'a', ctrlKey: true });
      expect(keynav.handleSelectionKey(event)).toBe(true);
      expect(keynav.selectedIds).toEqual(ITEMS);
    });

    it('returns false for a move that the model does not handle', () => {
      const { keynav } = createList({ selection: KeynavSelection.Single });
      const event = new KeyboardEvent('keydown', { key: 'ArrowDown' });
      expect(keynav.handleSelectionKey(event, 'b')).toBe(false);
      expect(keynav.selectedIds).toEqual([]);
    });
  });

  describe('in a grid', () => {
    it('selects the range in id order from the anchor to the new cell with Shift+Down', () => {
      const { keynav } = createGrid({
        selection: KeynavSelection.Multiple,
        selectionHandler: createSelection,
      });
      keynav.select('2');
      keynav.setFocusedId('2');
      key(keynav, KeyboardKey.ArrowDown, { shiftKey: true });
      expect(keynav.focusedId).toBe('5');
      expect(keynav.selectedIds).toEqual(['2', '3', '4', '5']);
    });

    it('moves focus only with the toggle modifier, including to a grid corner', () => {
      vi.stubGlobal('navigator', { platform: 'Win32' });
      const { keynav } = createGrid({
        selection: KeynavSelection.Multiple,
        selectionHandler: createSelection,
        defaultSelectedIds: ['2'],
      });
      keynav.setFocusedId('2');
      key(keynav, KeyboardKey.End, { ctrlKey: true });
      expect(keynav.focusedId).toBe('8');
      expect(keynav.selectedIds).toEqual(['2']);
    });
  });

  describe('in the spatial layout', () => {
    it('selects the range in id order from the anchor to the item the arrow reaches', () => {
      const { keynav } = createMasonry({
        selection: KeynavSelection.Multiple,
        selectionHandler: createSelection,
      });
      const first = MASONRY.ids[0];
      keynav.select(first);
      keynav.setFocusedId(first);
      key(keynav, KeyboardKey.ArrowRight, { shiftKey: true });
      const target = MASONRY.results[Direction.Right][first];
      expect(target).not.toBeNull();
      expect(keynav.focusedId).toBe(target);
      expect(keynav.selectedIds).toEqual(
        MASONRY.ids.slice(0, MASONRY.ids.indexOf(target as string) + 1),
      );
    });
  });
});
