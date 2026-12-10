import { afterEach, describe, expect, it } from 'vitest';
import { KeyboardKey } from '@keys/KeyboardKey';
import { stubBoundingRect, stubFixtureBoxes } from '@test/fixtureBoxes';
import type { FixtureBoxes } from '@test/fixtureBoxes';
import { getGridAriaIndices, getGridTargetId, resolveGridColumns } from './grid';
import type { GridNavigationOptions } from './types';

/** Eight items in a 3-column grid: the last row has two. */
const IDS = ['1', '2', '3', '4', '5', '6', '7', '8'];
const COLUMNS = 3;
const CELL = { width: 100, height: 50 };
const GAP = 10;
const ROW_PITCH = CELL.height + GAP;

function createElements(ids: readonly string[]): Record<string, HTMLElement> {
  return Object.fromEntries(
    ids.map((id) => {
      const element = document.createElement('div');
      document.body.append(element);
      return [id, element];
    }),
  );
}

/** Boxes for `ids` laid out row by row in `columns` columns, with a gap between cells. */
function layoutBoxes(ids: readonly string[], columns: number): FixtureBoxes {
  return Object.fromEntries(
    ids.map((id, index) => [
      id,
      {
        left: (index % columns) * (CELL.width + GAP),
        top: Math.floor(index / columns) * ROW_PITCH,
        ...CELL,
      },
    ]),
  );
}

interface Harness {
  elements: Record<string, HTMLElement>;
  container: HTMLElement;
  options: GridNavigationOptions;
}

function createHarness(
  overrides: Partial<GridNavigationOptions> = {},
  containerHeight = 2 * ROW_PITCH + GAP,
): Harness {
  const ids = overrides.ids ?? IDS;
  const elements = createElements(ids);
  stubFixtureBoxes(layoutBoxes(ids, overrides.columns ?? COLUMNS), elements);
  const container = document.createElement('div');
  document.body.append(container);
  stubBoundingRect(container, { left: 0, top: 0, width: 400, height: containerHeight });
  return {
    elements,
    container,
    options: {
      ids,
      disabled: new Set(),
      currentId: '2',
      columns: COLUMNS,
      wrap: false,
      container,
      getElement: (id) => elements[id],
      ...overrides,
    },
  };
}

function press(
  key: KeyboardKey,
  overrides: Partial<GridNavigationOptions> = {},
  init: KeyboardEventInit = {},
  containerHeight?: number,
): string | null {
  const { options } = createHarness(overrides, containerHeight);
  return getGridTargetId(new KeyboardEvent('keydown', { key, ...init }), options);
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('arrow keys', () => {
  it.each([
    ['2', KeyboardKey.ArrowDown, '5'],
    ['2', KeyboardKey.ArrowRight, '3'],
    ['2', KeyboardKey.ArrowLeft, '1'],
    ['5', KeyboardKey.ArrowUp, '2'],
    ['1', KeyboardKey.ArrowDown, '4'],
    ['3', KeyboardKey.ArrowDown, '6'],
    ['4', KeyboardKey.ArrowDown, '7'],
    ['5', KeyboardKey.ArrowDown, '8'],
    ['7', KeyboardKey.ArrowRight, '8'],
    ['8', KeyboardKey.ArrowLeft, '7'],
    ['8', KeyboardKey.ArrowUp, '5'],
    ['7', KeyboardKey.ArrowUp, '4'],
  ])('moves from item %s with %s to item %s', (currentId, key, expected) => {
    expect(press(key, { currentId })).toBe(expected);
  });

  it.each([
    ['1', KeyboardKey.ArrowUp],
    ['2', KeyboardKey.ArrowUp],
    ['3', KeyboardKey.ArrowUp],
    ['7', KeyboardKey.ArrowDown],
    ['8', KeyboardKey.ArrowDown],
    ['1', KeyboardKey.ArrowLeft],
    ['4', KeyboardKey.ArrowLeft],
    ['7', KeyboardKey.ArrowLeft],
    ['3', KeyboardKey.ArrowRight],
    ['6', KeyboardKey.ArrowRight],
    ['8', KeyboardKey.ArrowRight],
  ])('does not handle item %s with %s at the edge', (currentId, key) => {
    expect(press(key, { currentId })).toBeNull();
  });

  it('goes to the last item when Down leaves a column the last row lacks', () => {
    expect(press(KeyboardKey.ArrowDown, { currentId: '6' })).toBe('8');
    expect(press(KeyboardKey.ArrowDown, { currentId: '3' })).toBe('6');
  });
});

describe('Home and End', () => {
  it.each([
    ['2', KeyboardKey.Home, '1'],
    ['3', KeyboardKey.Home, '1'],
    ['6', KeyboardKey.Home, '4'],
    ['8', KeyboardKey.Home, '7'],
    ['1', KeyboardKey.Home, '1'],
    ['2', KeyboardKey.End, '3'],
    ['4', KeyboardKey.End, '6'],
    ['7', KeyboardKey.End, '8'],
    ['8', KeyboardKey.End, '8'],
    ['3', KeyboardKey.End, '3'],
  ])('moves from item %s with %s to item %s in its row', (currentId, key, expected) => {
    expect(press(key, { currentId })).toBe(expected);
  });

  it.each([
    [KeyboardKey.Home, '1', { ctrlKey: true }],
    [KeyboardKey.Home, '1', { metaKey: true }],
    [KeyboardKey.End, '8', { ctrlKey: true }],
    [KeyboardKey.End, '8', { metaKey: true }],
  ])('moves with %s and %o to the grid corner item %s', (key, expected, init) => {
    expect(press(key, { currentId: '2' }, init)).toBe(expected);
    expect(press(key, { currentId: '6' }, init)).toBe(expected);
  });

  it('goes to a corner from the corner itself', () => {
    expect(press(KeyboardKey.Home, { currentId: '1' }, { ctrlKey: true })).toBe('1');
    expect(press(KeyboardKey.End, { currentId: '8' }, { ctrlKey: true })).toBe('8');
  });

  it.each([false, true])('does not depend on wrap %s', (wrap) => {
    expect(press(KeyboardKey.Home, { currentId: '6', wrap })).toBe('4');
    expect(press(KeyboardKey.End, { currentId: '4', wrap })).toBe('6');
  });
});

describe('wrap', () => {
  it('does not leave the row with Left and Right when wrap is off', () => {
    expect(press(KeyboardKey.ArrowRight, { currentId: '3', wrap: false })).toBeNull();
    expect(press(KeyboardKey.ArrowLeft, { currentId: '4', wrap: false })).toBeNull();
  });

  it.each([
    ['3', KeyboardKey.ArrowRight, '4'],
    ['6', KeyboardKey.ArrowRight, '7'],
    ['4', KeyboardKey.ArrowLeft, '3'],
    ['7', KeyboardKey.ArrowLeft, '6'],
    ['2', KeyboardKey.ArrowRight, '3'],
    ['2', KeyboardKey.ArrowLeft, '1'],
  ])(
    'moves from item %s with %s to item %s when wrap is on',
    (currentId, key, expected) => {
      expect(press(key, { currentId, wrap: true })).toBe(expected);
    },
  );

  it('stops at the first and last cell of the grid', () => {
    expect(press(KeyboardKey.ArrowLeft, { currentId: '1', wrap: true })).toBeNull();
    expect(press(KeyboardKey.ArrowRight, { currentId: '8', wrap: true })).toBeNull();
  });

  it('does not wrap Up and Down', () => {
    expect(press(KeyboardKey.ArrowDown, { currentId: '8', wrap: true })).toBeNull();
    expect(press(KeyboardKey.ArrowUp, { currentId: '2', wrap: true })).toBeNull();
  });
});

describe('disabled cells', () => {
  it('skips a disabled cell in the same column for Up and Down', () => {
    expect(press(KeyboardKey.ArrowDown, { disabled: new Set(['5']) })).toBe('8');
    expect(
      press(KeyboardKey.ArrowUp, { currentId: '8', disabled: new Set(['5']) }),
    ).toBe('2');
  });

  it('stops when only disabled cells lie ahead in the column', () => {
    expect(press(KeyboardKey.ArrowDown, { disabled: new Set(['5', '8']) })).toBeNull();
    expect(
      press(KeyboardKey.ArrowUp, { currentId: '8', disabled: new Set(['5', '2']) }),
    ).toBeNull();
  });

  it('does not fall back to a neighbor when the ragged last item is disabled', () => {
    expect(
      press(KeyboardKey.ArrowDown, { currentId: '6', disabled: new Set(['8']) }),
    ).toBeNull();
  });

  it('skips a disabled cell in the row for Left and Right', () => {
    expect(
      press(KeyboardKey.ArrowRight, { currentId: '1', disabled: new Set(['2']) }),
    ).toBe('3');
    expect(
      press(KeyboardKey.ArrowLeft, { currentId: '3', disabled: new Set(['2']) }),
    ).toBe('1');
  });

  it('stops at the row end when only disabled cells lie ahead and wrap is off', () => {
    const disabled = new Set(['2', '3']);
    expect(press(KeyboardKey.ArrowRight, { currentId: '1', disabled })).toBeNull();
  });

  it('runs on into the next row over disabled cells when wrap is on', () => {
    const disabled = new Set(['2', '3']);
    expect(
      press(KeyboardKey.ArrowRight, { currentId: '1', disabled, wrap: true }),
    ).toBe('4');
    expect(
      press(KeyboardKey.ArrowLeft, {
        currentId: '4',
        disabled: new Set(['3', '2']),
        wrap: true,
      }),
    ).toBe('1');
  });

  it('skips disabled cells at the row edges for Home and End', () => {
    expect(press(KeyboardKey.Home, { currentId: '3', disabled: new Set(['1']) })).toBe(
      '2',
    );
    expect(press(KeyboardKey.End, { currentId: '1', disabled: new Set(['3']) })).toBe(
      '2',
    );
    expect(
      press(KeyboardKey.Home, { currentId: '3', disabled: new Set(['1', '2']) }),
    ).toBe('3');
    expect(press(KeyboardKey.End, { currentId: '7', disabled: new Set(['8']) })).toBe(
      '7',
    );
  });

  it('skips disabled cells at the grid corners for Ctrl+Home and Ctrl+End', () => {
    const init = { ctrlKey: true };
    expect(press(KeyboardKey.Home, { disabled: new Set(['1', '2']) }, init)).toBe('3');
    expect(press(KeyboardKey.End, { disabled: new Set(['8', '7']) }, init)).toBe('6');
    expect(press(KeyboardKey.Home, { disabled: new Set(IDS) }, init)).toBeNull();
  });
});

describe('Page Up and Page Down', () => {
  const twoRows = 2 * ROW_PITCH + GAP;
  const oneRow = ROW_PITCH + GAP;

  it.each([
    ['1', KeyboardKey.PageDown, '7'],
    ['2', KeyboardKey.PageDown, '8'],
    ['3', KeyboardKey.PageDown, '8'],
    ['4', KeyboardKey.PageDown, '7'],
    ['8', KeyboardKey.PageUp, '2'],
    ['7', KeyboardKey.PageUp, '1'],
    ['5', KeyboardKey.PageUp, '2'],
  ])('moves two rows from item %s with %s to item %s', (currentId, key, expected) => {
    expect(press(key, { currentId }, {}, twoRows)).toBe(expected);
  });

  it('stops at the last and first row', () => {
    expect(press(KeyboardKey.PageDown, { currentId: '7' }, {}, twoRows)).toBeNull();
    expect(press(KeyboardKey.PageDown, { currentId: '8' }, {}, twoRows)).toBeNull();
    expect(press(KeyboardKey.PageUp, { currentId: '1' }, {}, twoRows)).toBeNull();
  });

  it('moves one row when one row fits in the container', () => {
    expect(press(KeyboardKey.PageDown, { currentId: '1' }, {}, oneRow)).toBe('4');
    expect(press(KeyboardKey.PageUp, { currentId: '8' }, {}, oneRow)).toBe('5');
  });

  it('measures a row from top edge to top edge, gap included', () => {
    const justUnderTwoRows = 2 * ROW_PITCH - 1;
    expect(justUnderTwoRows).toBeGreaterThanOrEqual(2 * CELL.height);
    expect(press(KeyboardKey.PageDown, { currentId: '1' }, {}, justUnderTwoRows)).toBe(
      '4',
    );
  });

  it('moves at least one row when the container is shorter than a row or has no height', () => {
    expect(press(KeyboardKey.PageDown, { currentId: '1' }, {}, CELL.height / 2)).toBe(
      '4',
    );
    expect(press(KeyboardKey.PageDown, { currentId: '1' }, {}, 0)).toBe('4');
  });

  it('moves one row without a container', () => {
    expect(press(KeyboardKey.PageDown, { currentId: '1', container: null })).toBe('4');
  });

  it('uses the item height as the row height when only one row has elements', () => {
    const { options, elements } = createHarness(
      { currentId: '1' },
      2 * CELL.height + 10,
    );
    const withoutLaterRows = {
      ...options,
      getElement: (id: string) =>
        ['4', '5', '6', '7', '8'].includes(id) ? undefined : elements[id],
    };
    const event = new KeyboardEvent('keydown', { key: KeyboardKey.PageDown });
    expect(getGridTargetId(event, withoutLaterRows)).toBe('7');
  });

  it('keeps the column and skips disabled cells further along', () => {
    expect(
      press(
        KeyboardKey.PageDown,
        { currentId: '1', disabled: new Set(['7']) },
        {},
        twoRows,
      ),
    ).toBeNull();
    expect(
      press(
        KeyboardKey.PageDown,
        { currentId: '1', disabled: new Set(['4']) },
        {},
        oneRow,
      ),
    ).toBe('7');
    expect(
      press(
        KeyboardKey.PageUp,
        { currentId: '8', disabled: new Set(['2']) },
        {},
        twoRows,
      ),
    ).toBeNull();
  });

  it('ignores wrap', () => {
    expect(
      press(KeyboardKey.PageDown, { currentId: '8', wrap: true }, {}, twoRows),
    ).toBeNull();
  });
});

describe('columns', () => {
  it('uses the columns option when it is set, whatever the boxes say', () => {
    const { options } = createHarness({ columns: 2 });
    expect(resolveGridColumns(options)).toBe(2);
    expect(resolveGridColumns({ ...options, columns: 3 })).toBe(3);
  });

  it('infers the columns from the first row of the boxes when the option is not set', () => {
    const { options } = createHarness({ columns: 4 });
    expect(resolveGridColumns({ ...options, columns: undefined })).toBe(4);
    const three = createHarness();
    expect(resolveGridColumns({ ...three.options, columns: undefined })).toBe(3);
  });

  it('navigates with the inferred columns', () => {
    const { options } = createHarness({ currentId: '2' });
    const event = new KeyboardEvent('keydown', { key: KeyboardKey.ArrowDown });
    expect(getGridTargetId(event, { ...options, columns: undefined })).toBe('5');
  });

  it('infers from the first registered item when the first ids have no element', () => {
    const { options, elements } = createHarness();
    const getElement = (id: string) => (id === '1' ? undefined : elements[id]);
    // Items 2 and 3 share the first remaining top edge; item 4 starts the next row.
    expect(resolveGridColumns({ ...options, columns: undefined, getElement })).toBe(2);
  });

  it('treats row tops that differ by sub-pixel rounding as one row', () => {
    const { options, elements } = createHarness();
    stubBoundingRect(elements['2'], { left: 110, top: 0.4, ...CELL });
    expect(resolveGridColumns({ ...options, columns: undefined })).toBe(3);
  });

  it.each([0, -2, 2.5, Number.NaN])(
    'ignores the invalid columns option %s',
    (columns) => {
      const { options } = createHarness();
      expect(resolveGridColumns({ ...options, columns })).toBe(3);
    },
  );

  it('falls back to one column when nothing is measured and the option is not set', () => {
    const { options } = createHarness();
    const bare = { ...options, columns: undefined, getElement: () => undefined };
    expect(resolveGridColumns(bare)).toBe(1);
    const event = new KeyboardEvent('keydown', { key: KeyboardKey.ArrowDown });
    expect(getGridTargetId(event, { ...bare, currentId: '2' })).toBe('3');
  });
});

describe('aria indices', () => {
  it.each([
    ['1', 1, 1],
    ['2', 1, 2],
    ['3', 1, 3],
    ['4', 2, 1],
    ['5', 2, 2],
    ['6', 2, 3],
    ['7', 3, 1],
    ['8', 3, 2],
  ])('gives item %s row %s and column %s', (id, row, column) => {
    const { options } = createHarness();
    expect(getGridAriaIndices(id, options)).toEqual({
      'aria-rowindex': row,
      'aria-colindex': column,
    });
  });

  it('uses the inferred columns', () => {
    const { options } = createHarness();
    expect(getGridAriaIndices('5', { ...options, columns: undefined })).toEqual({
      'aria-rowindex': 2,
      'aria-colindex': 2,
    });
  });

  it('gives disabled items their indices too', () => {
    const { options } = createHarness({ disabled: new Set(['5']) });
    expect(getGridAriaIndices('5', options)).toEqual({
      'aria-rowindex': 2,
      'aria-colindex': 2,
    });
  });

  it('returns null for an id that is not in the list', () => {
    const { options } = createHarness();
    expect(getGridAriaIndices('9', options)).toBeNull();
  });

  it('matches the cell that navigation lands on', () => {
    const { options } = createHarness({ currentId: '6' });
    const event = new KeyboardEvent('keydown', { key: KeyboardKey.ArrowDown });
    const target = getGridTargetId(event, options);
    expect(target).toBe('8');
    expect(getGridAriaIndices(target ?? '', options)).toEqual({
      'aria-rowindex': 3,
      'aria-colindex': 2,
    });
  });
});

describe('keys that are not handled', () => {
  it.each([
    KeyboardKey.Enter,
    KeyboardKey.NumpadEnter,
    KeyboardKey.Space,
    KeyboardKey.Escape,
    KeyboardKey.Tab,
    KeyboardKey.F2,
    KeyboardKey.F10,
    KeyboardKey.ContextMenu,
  ])('ignores %s', (key) => {
    expect(press(key)).toBeNull();
  });

  it('ignores a key that is not a KeyboardKey', () => {
    const { options } = createHarness();
    expect(
      getGridTargetId(new KeyboardEvent('keydown', { key: 'a' }), options),
    ).toBeNull();
  });

  it.each([
    KeyboardKey.ArrowDown,
    KeyboardKey.ArrowUp,
    KeyboardKey.ArrowLeft,
    KeyboardKey.ArrowRight,
    KeyboardKey.Home,
    KeyboardKey.End,
    KeyboardKey.PageUp,
    KeyboardKey.PageDown,
  ])('ignores %s while Alt is held', (key) => {
    expect(press(key, { wrap: true }, { altKey: true })).toBeNull();
    expect(press(key, { wrap: true }, { altKey: true, ctrlKey: true })).toBeNull();
  });
});

describe('current item and empty grids', () => {
  it('handles no row-relative key without a current item', () => {
    [
      KeyboardKey.ArrowDown,
      KeyboardKey.ArrowUp,
      KeyboardKey.ArrowLeft,
      KeyboardKey.ArrowRight,
      KeyboardKey.Home,
      KeyboardKey.End,
      KeyboardKey.PageUp,
      KeyboardKey.PageDown,
    ].forEach((key) => {
      expect(press(key, { currentId: null, wrap: true })).toBeNull();
      expect(press(key, { currentId: 'x', wrap: true })).toBeNull();
    });
  });

  it('still handles Ctrl+Home and Ctrl+End without a current item', () => {
    expect(press(KeyboardKey.Home, { currentId: null }, { ctrlKey: true })).toBe('1');
    expect(press(KeyboardKey.End, { currentId: null }, { metaKey: true })).toBe('8');
  });

  it('handles nothing for an empty list', () => {
    Object.values(KeyboardKey).forEach((key) => {
      expect(
        press(key, { ids: [], currentId: null, wrap: true }, { ctrlKey: true }),
      ).toBeNull();
    });
  });

  it('handles a single item', () => {
    const single = { ids: ['1'], currentId: '1' };
    expect(press(KeyboardKey.ArrowDown, single)).toBeNull();
    expect(press(KeyboardKey.ArrowRight, { ...single, wrap: true })).toBeNull();
    expect(press(KeyboardKey.PageDown, single)).toBeNull();
    expect(press(KeyboardKey.Home, single)).toBe('1');
    expect(press(KeyboardKey.End, single, { ctrlKey: true })).toBe('1');
  });

  it('treats a grid wider than the list as one row', () => {
    const wide = { columns: 5, ids: ['1', '2', '3'] };
    expect(press(KeyboardKey.ArrowDown, { ...wide, currentId: '2' })).toBeNull();
    expect(press(KeyboardKey.End, { ...wide, currentId: '1' })).toBe('3');
  });
});
