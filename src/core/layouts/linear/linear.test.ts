import { describe, expect, it } from 'vitest';
import { KeyboardKey } from '@keys/KeyboardKey';
import { KeynavLayout } from '@core/enums';
import { getLinearTargetId } from './linear';
import type { LinearNavigationOptions } from './types';

const IDS = ['a', 'b', 'c'];

function press(
  key: string,
  options: Partial<LinearNavigationOptions> = {},
  init: KeyboardEventInit = {},
): string | null {
  return getLinearTargetId(new KeyboardEvent('keydown', { key, ...init }), {
    ids: IDS,
    disabled: new Set(),
    currentId: 'b',
    layout: KeynavLayout.Vertical,
    wrap: false,
    ...options,
  });
}

describe('vertical layout', () => {
  it.each([
    [KeyboardKey.ArrowDown, 'c'],
    [KeyboardKey.ArrowUp, 'a'],
    [KeyboardKey.Home, 'a'],
    [KeyboardKey.End, 'c'],
  ])('moves from b with %s to %s', (key, expected) => {
    expect(press(key)).toBe(expected);
  });

  it.each([KeyboardKey.ArrowLeft, KeyboardKey.ArrowRight])(
    'does not handle %s, which belongs to the other axis',
    (key) => {
      expect(press(key)).toBeNull();
    },
  );

  it.each([false, true])('ignores rtl %s', (rtl) => {
    expect(press(KeyboardKey.ArrowDown, { rtl })).toBe('c');
    expect(press(KeyboardKey.ArrowUp, { rtl })).toBe('a');
  });
});

describe('horizontal layout', () => {
  const layout = KeynavLayout.Horizontal;

  it.each([
    [KeyboardKey.ArrowRight, 'c'],
    [KeyboardKey.ArrowLeft, 'a'],
    [KeyboardKey.Home, 'a'],
    [KeyboardKey.End, 'c'],
  ])('moves from b with %s to %s when left to right', (key, expected) => {
    expect(press(key, { layout })).toBe(expected);
  });

  it.each([
    [KeyboardKey.ArrowLeft, 'c'],
    [KeyboardKey.ArrowRight, 'a'],
  ])('moves from b with %s to %s when right to left', (key, expected) => {
    expect(press(key, { layout, rtl: true })).toBe(expected);
  });

  it('keeps Home on the first item and End on the last when right to left', () => {
    expect(press(KeyboardKey.Home, { layout, rtl: true })).toBe('a');
    expect(press(KeyboardKey.End, { layout, rtl: true })).toBe('c');
  });

  it.each([KeyboardKey.ArrowUp, KeyboardKey.ArrowDown])(
    'does not handle %s, which belongs to the other axis',
    (key) => {
      expect(press(key, { layout })).toBeNull();
      expect(press(key, { layout, rtl: true })).toBeNull();
    },
  );
});

describe('wrap', () => {
  it.each([
    [KeynavLayout.Vertical, KeyboardKey.ArrowDown, 'c', 'a'],
    [KeynavLayout.Vertical, KeyboardKey.ArrowUp, 'a', 'c'],
    [KeynavLayout.Horizontal, KeyboardKey.ArrowRight, 'c', 'a'],
    [KeynavLayout.Horizontal, KeyboardKey.ArrowLeft, 'a', 'c'],
  ])(
    'in %s layout, %s at the edge (%s) stops without wrap and goes to %s with wrap',
    (layout, key, currentId, wrapped) => {
      expect(press(key, { layout, currentId, wrap: false })).toBeNull();
      expect(press(key, { layout, currentId, wrap: true })).toBe(wrapped);
    },
  );

  it('wraps right to left in the mirrored direction', () => {
    const options = { layout: KeynavLayout.Horizontal, rtl: true, wrap: true };
    expect(press(KeyboardKey.ArrowLeft, { ...options, currentId: 'c' })).toBe('a');
    expect(press(KeyboardKey.ArrowRight, { ...options, currentId: 'a' })).toBe('c');
  });

  it.each([false, true])('does not change Home and End when wrap is %s', (wrap) => {
    expect(press(KeyboardKey.Home, { wrap, currentId: 'a' })).toBe('a');
    expect(press(KeyboardKey.End, { wrap, currentId: 'c' })).toBe('c');
  });
});

describe('disabled items', () => {
  it('skips a disabled item in the middle in both directions', () => {
    const disabled = new Set(['b']);
    expect(press(KeyboardKey.ArrowDown, { disabled, currentId: 'a' })).toBe('c');
    expect(press(KeyboardKey.ArrowUp, { disabled, currentId: 'c' })).toBe('a');
  });

  it('skips a disabled first item for Home and a disabled last item for End', () => {
    expect(press(KeyboardKey.Home, { disabled: new Set(['a']) })).toBe('b');
    expect(press(KeyboardKey.End, { disabled: new Set(['c']) })).toBe('b');
  });

  it('skips several disabled items at either edge for Home and End', () => {
    const ids = ['a', 'b', 'c', 'd', 'e'];
    const disabled = new Set(['a', 'b', 'd', 'e']);
    expect(press(KeyboardKey.Home, { ids, disabled, currentId: 'c' })).toBe('c');
    expect(press(KeyboardKey.End, { ids, disabled, currentId: 'c' })).toBe('c');
  });

  it('stops at the edge when only disabled items lie ahead and wrap is off', () => {
    expect(press(KeyboardKey.ArrowDown, { disabled: new Set(['c']) })).toBeNull();
    expect(press(KeyboardKey.ArrowUp, { disabled: new Set(['a']) })).toBeNull();
  });

  it('wraps past disabled items at the edges', () => {
    const options = { wrap: true };
    expect(press(KeyboardKey.ArrowDown, { ...options, disabled: new Set(['c']) })).toBe(
      'a',
    );
    expect(press(KeyboardKey.ArrowUp, { ...options, disabled: new Set(['a']) })).toBe(
      'c',
    );
    expect(
      press(KeyboardKey.ArrowDown, { ...options, disabled: new Set(['c', 'a']) }),
    ).toBe('b');
  });

  it('skips disabled items in a horizontal right to left list', () => {
    const options = {
      layout: KeynavLayout.Horizontal,
      rtl: true,
      disabled: new Set(['c']),
    };
    expect(press(KeyboardKey.ArrowLeft, options)).toBeNull();
    expect(press(KeyboardKey.ArrowRight, options)).toBe('a');
    expect(press(KeyboardKey.End, options)).toBe('b');
  });

  it('handles nothing when every item is disabled', () => {
    const disabled = new Set(IDS);
    [
      KeyboardKey.ArrowDown,
      KeyboardKey.ArrowUp,
      KeyboardKey.Home,
      KeyboardKey.End,
    ].forEach((key) => {
      expect(press(key, { disabled, currentId: null, wrap: true })).toBeNull();
    });
  });
});

describe('single item and empty lists', () => {
  const single = { ids: ['a'], currentId: 'a' };

  it('stops for the arrows without wrap but still handles Home and End', () => {
    expect(press(KeyboardKey.ArrowDown, single)).toBeNull();
    expect(press(KeyboardKey.ArrowUp, single)).toBeNull();
    expect(press(KeyboardKey.Home, single)).toBe('a');
    expect(press(KeyboardKey.End, single)).toBe('a');
  });

  it('wraps back to the same item with wrap on', () => {
    expect(press(KeyboardKey.ArrowDown, { ...single, wrap: true })).toBe('a');
    expect(press(KeyboardKey.ArrowUp, { ...single, wrap: true })).toBe('a');
  });

  it('handles nothing for an empty list', () => {
    const empty = { ids: [], currentId: null, wrap: true };
    [
      KeyboardKey.ArrowDown,
      KeyboardKey.ArrowUp,
      KeyboardKey.Home,
      KeyboardKey.End,
    ].forEach((key) => {
      expect(press(key, empty)).toBeNull();
    });
  });
});

describe('current item', () => {
  it('handles no arrow key when there is no current item', () => {
    expect(press(KeyboardKey.ArrowDown, { currentId: null })).toBeNull();
    expect(press(KeyboardKey.ArrowUp, { currentId: null, wrap: true })).toBeNull();
  });

  it('handles no arrow key when the current item is not in the list', () => {
    expect(press(KeyboardKey.ArrowDown, { currentId: 'x', wrap: true })).toBeNull();
    expect(press(KeyboardKey.ArrowUp, { currentId: 'x', wrap: true })).toBeNull();
  });

  it('still handles Home and End without a current item', () => {
    expect(press(KeyboardKey.Home, { currentId: null })).toBe('a');
    expect(press(KeyboardKey.End, { currentId: null })).toBe('c');
  });
});

describe('keys that are not handled', () => {
  it.each([
    KeyboardKey.PageUp,
    KeyboardKey.PageDown,
    KeyboardKey.Enter,
    KeyboardKey.Space,
    KeyboardKey.Escape,
    KeyboardKey.Tab,
    KeyboardKey.F2,
    KeyboardKey.F10,
    KeyboardKey.ContextMenu,
  ])('ignores %s', (key) => {
    expect(press(key)).toBeNull();
    expect(press(key, { layout: KeynavLayout.Horizontal })).toBeNull();
  });

  it('ignores a key that is not a KeyboardKey', () => {
    expect(press('a')).toBeNull();
    expect(press('')).toBeNull();
  });

  it.each([KeynavLayout.Grid, KeynavLayout.Spatial])(
    'ignores every navigation key in the %s layout',
    (layout) => {
      [
        KeyboardKey.ArrowDown,
        KeyboardKey.ArrowUp,
        KeyboardKey.ArrowLeft,
        KeyboardKey.ArrowRight,
        KeyboardKey.Home,
        KeyboardKey.End,
      ].forEach((key) => {
        expect(press(key, { layout, wrap: true })).toBeNull();
      });
    },
  );
});

describe('Alt', () => {
  it.each([
    [KeynavLayout.Vertical, KeyboardKey.ArrowDown],
    [KeynavLayout.Vertical, KeyboardKey.ArrowUp],
    [KeynavLayout.Horizontal, KeyboardKey.ArrowRight],
    [KeynavLayout.Horizontal, KeyboardKey.ArrowLeft],
    [KeynavLayout.Vertical, KeyboardKey.Home],
    [KeynavLayout.Horizontal, KeyboardKey.End],
  ])('ignores %s layout key %s while Alt is held', (layout, key) => {
    expect(press(key, { layout, wrap: true }, { altKey: true })).toBeNull();
  });
});

describe('key matching', () => {
  it('matches on the key value, so a numpad arrow works', () => {
    expect(press(KeyboardKey.ArrowDown, {}, { code: 'Numpad2' })).toBe('c');
  });
});
