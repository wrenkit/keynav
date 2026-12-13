import { afterEach, describe, expect, it } from 'vitest';
import { Direction } from '@core/enums';
import { KeyboardKey } from '@keys/KeyboardKey';
import { stubFixtureBoxes } from '@test/fixtureBoxes';
import type { FixtureBoxes } from '@test/fixtureBoxes';
import { EVEN_GRID, MASONRY, RAGGED_GRID } from '../pickNeighbor/pickNeighbor.fixtures';
import type { BoxLayout } from '../pickNeighbor/pickNeighbor.fixtures';
import { getSpatialTargetId } from './spatial';
import type { SpatialNavigationOptions } from './types';

const ARROW_KEYS: Record<Direction, KeyboardKey> = {
  [Direction.Up]: KeyboardKey.ArrowUp,
  [Direction.Down]: KeyboardKey.ArrowDown,
  [Direction.Left]: KeyboardKey.ArrowLeft,
  [Direction.Right]: KeyboardKey.ArrowRight,
};

const DIRECTIONS = Object.values(Direction);

let restore: Array<() => void> = [];

afterEach(() => {
  restore.forEach((undo) => undo());
  restore = [];
});

/** Elements whose boxes are the fixture's, so the handler reads them like a browser's layout. */
function elementsFor(boxes: FixtureBoxes): Record<string, HTMLElement> {
  const elements = Object.fromEntries(
    Object.keys(boxes).map((id) => [id, document.createElement('div')]),
  );
  restore.push(stubFixtureBoxes(boxes, elements));
  return elements;
}

function optionsFor(
  layout: BoxLayout,
  currentId: string | null,
  extra: Partial<SpatialNavigationOptions> = {},
): SpatialNavigationOptions {
  const elements = elementsFor(layout.boxes);
  return {
    ids: layout.ids,
    disabled: new Set<string>(),
    currentId,
    wrap: false,
    getElement: (id) => elements[id],
    ...extra,
  };
}

function press(
  key: string,
  options: SpatialNavigationOptions,
  init: KeyboardEventInit = {},
) {
  return getSpatialTargetId(new KeyboardEvent('keydown', { key, ...init }), options);
}

describe('arrow keys', () => {
  it.each([
    ['even grid', EVEN_GRID],
    ['grid with a ragged last row', RAGGED_GRID],
    ['masonry', MASONRY],
  ])('pick what pickNeighbor picks from every item of the %s', (_, layout) => {
    DIRECTIONS.forEach((direction) => {
      layout.ids.forEach((id) => {
        expect(
          press(ARROW_KEYS[direction], optionsFor(layout, id)),
          `${direction} from ${id}`,
        ).toBe(layout.results[direction][id]);
      });
    });
  });

  it('mirrors Left and Right when rtl is on, and leaves Up and Down alone', () => {
    DIRECTIONS.forEach((direction) => {
      MASONRY.ids.forEach((id) => {
        const flipped = {
          [Direction.Left]: Direction.Right,
          [Direction.Right]: Direction.Left,
          [Direction.Up]: Direction.Up,
          [Direction.Down]: Direction.Down,
        }[direction];
        expect(
          press(ARROW_KEYS[direction], optionsFor(MASONRY, id, { rtl: true })),
          `${direction} from ${id}`,
        ).toBe(MASONRY.results[flipped][id]);
      });
    });
  });

  it('reads the boxes of the registered elements, in document order for ties', () => {
    const options = optionsFor(EVEN_GRID, '5');
    expect(press(KeyboardKey.ArrowRight, options)).toBe('6');
    expect(press(KeyboardKey.ArrowDown, options)).toBe('8');
  });

  it('never picks a disabled item, and looks past it along the row', () => {
    const disabled = new Set(['2']);
    expect(
      press(KeyboardKey.ArrowRight, optionsFor(EVEN_GRID, '1', { disabled })),
    ).toBe('3');
    expect(press(KeyboardKey.ArrowDown, optionsFor(EVEN_GRID, '2', { disabled }))).toBe(
      '5',
    );
  });

  it('never picks an item that has no element', () => {
    const options = optionsFor(EVEN_GRID, '1');
    const withoutTwo = {
      ...options,
      getElement: (id: string) => (id === '2' ? undefined : options.getElement(id)),
    };
    expect(press(KeyboardKey.ArrowRight, withoutTwo)).toBe('3');
  });

  it('passes rowTolerance to the pick', () => {
    const layout: BoxLayout = {
      ids: ['a', 'near', 'far'],
      boxes: {
        a: { left: 0, top: 0, width: 100, height: 40 },
        near: { left: 110, top: 30, width: 100, height: 40 },
        far: { left: 220, top: 0, width: 100, height: 40 },
      },
      results: EVEN_GRID.results,
    };
    expect(press(KeyboardKey.ArrowRight, optionsFor(layout, 'a'))).toBe('far');
    expect(
      press(KeyboardKey.ArrowRight, optionsFor(layout, 'a', { rowTolerance: 40 })),
    ).toBe('near');
  });

  it('is not handled when no item lies that way and wrap is off', () => {
    expect(press(KeyboardKey.ArrowRight, optionsFor(EVEN_GRID, '3'))).toBeNull();
    expect(press(KeyboardKey.ArrowUp, optionsFor(EVEN_GRID, '2'))).toBeNull();
  });

  it('is not handled when the current item has no element or is not in the list', () => {
    const options = optionsFor(EVEN_GRID, '5');
    expect(
      press(KeyboardKey.ArrowRight, { ...options, getElement: () => undefined }),
    ).toBeNull();
    expect(press(KeyboardKey.ArrowRight, { ...options, currentId: null })).toBeNull();
    expect(press(KeyboardKey.ArrowRight, { ...options, currentId: 'x' })).toBeNull();
  });
});

describe('wrap', () => {
  it.each([
    [EVEN_GRID, '3', KeyboardKey.ArrowRight, '1'],
    [EVEN_GRID, '1', KeyboardKey.ArrowLeft, '3'],
    [EVEN_GRID, '2', KeyboardKey.ArrowUp, '8'],
    [EVEN_GRID, '8', KeyboardKey.ArrowDown, '2'],
    [EVEN_GRID, '9', KeyboardKey.ArrowRight, '7'],
    [MASONRY, 'C1', KeyboardKey.ArrowRight, 'A1'],
    [MASONRY, 'A1', KeyboardKey.ArrowLeft, 'C1'],
    [MASONRY, 'A2', KeyboardKey.ArrowDown, 'A1'],
    [MASONRY, 'B1', KeyboardKey.ArrowUp, 'B3'],
  ])(
    'in the %#: from %s at the edge, %s goes to the farthest item of the same band',
    (layout, from, key, expected) => {
      expect(press(key, optionsFor(layout, from, { wrap: true }))).toBe(expected);
    },
  );

  it('does not wrap when wrap is off', () => {
    expect(press(KeyboardKey.ArrowRight, optionsFor(MASONRY, 'C1'))).toBeNull();
  });

  it('does not wrap when an item lies ahead, even a nearer one in another band', () => {
    expect(
      press(KeyboardKey.ArrowRight, optionsFor(MASONRY, 'A1', { wrap: true })),
    ).toBe(MASONRY.results[Direction.Right].A1);
  });

  it('skips disabled items when it wraps', () => {
    const disabled = new Set(['1']);
    expect(
      press(
        KeyboardKey.ArrowRight,
        optionsFor(EVEN_GRID, '3', { wrap: true, disabled }),
      ),
    ).toBe('2');
  });

  it('stays put (not handled) when the band holds no other item', () => {
    expect(
      press(KeyboardKey.ArrowRight, optionsFor(MASONRY, 'C2', { wrap: true })),
    ).toBeNull();
  });

  it('wraps with the arrows swapped when rtl is on', () => {
    expect(
      press(
        KeyboardKey.ArrowLeft,
        optionsFor(EVEN_GRID, '3', { wrap: true, rtl: true }),
      ),
    ).toBe('1');
    expect(
      press(
        KeyboardKey.ArrowRight,
        optionsFor(EVEN_GRID, '1', { wrap: true, rtl: true }),
      ),
    ).toBe('3');
  });
});

describe('Home and End', () => {
  it('go to the first and last enabled item in document order, not on screen', () => {
    const options = optionsFor(MASONRY, 'B2');
    expect(press(KeyboardKey.Home, options)).toBe(MASONRY.ids[0]);
    expect(press(KeyboardKey.End, options)).toBe(MASONRY.ids[MASONRY.ids.length - 1]);
  });

  it('skip disabled items', () => {
    const disabled = new Set([MASONRY.ids[0], MASONRY.ids[MASONRY.ids.length - 1]]);
    const options = optionsFor(MASONRY, 'B2', { disabled });
    expect(press(KeyboardKey.Home, options)).toBe(MASONRY.ids[1]);
    expect(press(KeyboardKey.End, options)).toBe(MASONRY.ids[MASONRY.ids.length - 2]);
  });

  it('ignore wrap and rtl, and need no current item', () => {
    const options = optionsFor(MASONRY, null, { wrap: true, rtl: true });
    expect(press(KeyboardKey.Home, options)).toBe(MASONRY.ids[0]);
    expect(press(KeyboardKey.End, options)).toBe(MASONRY.ids[MASONRY.ids.length - 1]);
  });

  it('are not handled when every item is disabled', () => {
    const options = optionsFor(MASONRY, 'B2', { disabled: new Set(MASONRY.ids) });
    expect(press(KeyboardKey.Home, options)).toBeNull();
    expect(press(KeyboardKey.End, options)).toBeNull();
  });
});

describe('other keys', () => {
  it.each([
    KeyboardKey.PageUp,
    KeyboardKey.PageDown,
    KeyboardKey.Enter,
    KeyboardKey.Tab,
    KeyboardKey.Escape,
    'a',
    'constructor',
    '__proto__',
  ])('does not handle %s', (key) => {
    expect(press(key, optionsFor(MASONRY, 'B2'))).toBeNull();
  });

  it.each([KeyboardKey.ArrowRight, KeyboardKey.Home, KeyboardKey.End])(
    'does not handle %s with Alt held',
    (key) => {
      expect(press(key, optionsFor(MASONRY, 'B2'), { altKey: true })).toBeNull();
    },
  );
});
