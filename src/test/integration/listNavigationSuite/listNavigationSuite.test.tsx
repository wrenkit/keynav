import { describe, expect, it } from 'vitest';
import { KeyboardKey } from '@keys/KeyboardKey';
import { KeynavLayout } from '@react';
import { press, readCollection, tab } from '../keyboardSession';
import {
  disableItems,
  FRUIT_IDS,
  FRUIT_ITEMS,
  LISTBOX_LABEL,
  renderListbox,
} from '../fixtures';
import type { ListboxProps } from '../Listbox';

const FIRST = FRUIT_IDS[0];
const LAST = FRUIT_IDS[FRUIT_IDS.length - 1];

function key(name: KeyboardKey): string {
  return `{${name}}`;
}

function setup(props: Partial<ListboxProps> = {}) {
  return renderListbox({ label: LISTBOX_LABEL, items: FRUIT_ITEMS, ...props });
}

describe('list: roving tab stop', () => {
  it('starts with the first item as the only tab stop and no selection state', () => {
    const { list } = setup();
    const snapshot = readCollection(list);
    expect(snapshot.tabStopIds).toEqual([FIRST]);
    expect(snapshot.focusedId).toBeNull();
    expect(snapshot.selectableIds).toEqual([]);
  });

  it('Tab enters on the tab stop and the next Tab leaves the collection in one stop', async () => {
    const { list, user, after, enter } = setup();
    await enter();
    expect(readCollection(list).focusedId).toBe(FIRST);
    await tab(user, list);
    expect(after).toHaveFocus();
    expect(readCollection(list).focusedId).toBeNull();
  });

  it('Shift+Tab from after the list comes back to the item focus last moved to', async () => {
    const { list, user, after, enter } = setup();
    await enter();
    await press(user, list, key(KeyboardKey.ArrowDown));
    await press(user, list, key(KeyboardKey.ArrowDown));
    await tab(user, list);
    expect(after).toHaveFocus();
    await tab(user, list, true);
    const snapshot = readCollection(list);
    expect(snapshot.focusedId).toBe(FRUIT_IDS[2]);
    expect(snapshot.tabStopIds).toEqual([FRUIT_IDS[2]]);
  });
});

describe('list: vertical arrows', () => {
  it('ArrowDown walks every item and ArrowUp walks back, one tab stop after every key', async () => {
    const { list, enter, user } = setup();
    await enter();
    for (const id of FRUIT_IDS.slice(1)) {
      const snapshot = await press(user, list, key(KeyboardKey.ArrowDown));
      expect(snapshot.focusedId).toBe(id);
      expect(snapshot.tabStopIds).toEqual([id]);
    }
    for (const id of FRUIT_IDS.slice(0, -1).reverse()) {
      const snapshot = await press(user, list, key(KeyboardKey.ArrowUp));
      expect(snapshot.focusedId).toBe(id);
      expect(snapshot.tabStopIds).toEqual([id]);
    }
  });

  it('stays on the first and last item without wrap', async () => {
    const { list, enter, user } = setup();
    await enter();
    expect((await press(user, list, key(KeyboardKey.ArrowUp))).focusedId).toBe(FIRST);
    await press(user, list, key(KeyboardKey.End));
    expect((await press(user, list, key(KeyboardKey.ArrowDown))).focusedId).toBe(LAST);
  });

  it('wraps from the last item to the first and back with wrap on', async () => {
    const { list, enter, user } = setup({ wrap: true });
    await enter();
    expect((await press(user, list, key(KeyboardKey.ArrowUp))).focusedId).toBe(LAST);
    expect((await press(user, list, key(KeyboardKey.ArrowDown))).focusedId).toBe(FIRST);
  });

  it('ignores the horizontal arrows in a vertical list', async () => {
    const { list, enter, user } = setup();
    await enter();
    await press(user, list, key(KeyboardKey.ArrowDown));
    expect((await press(user, list, key(KeyboardKey.ArrowRight))).focusedId).toBe(
      FRUIT_IDS[1],
    );
    expect((await press(user, list, key(KeyboardKey.ArrowLeft))).focusedId).toBe(
      FRUIT_IDS[1],
    );
  });
});

describe('list: Home and End', () => {
  it('End goes to the last item and Home to the first, moving the tab stop with focus', async () => {
    const { list, enter, user } = setup();
    await enter();
    await press(user, list, key(KeyboardKey.ArrowDown));
    const end = await press(user, list, key(KeyboardKey.End));
    expect(end.focusedId).toBe(LAST);
    expect(end.tabStopIds).toEqual([LAST]);
    const home = await press(user, list, key(KeyboardKey.Home));
    expect(home.focusedId).toBe(FIRST);
    expect(home.tabStopIds).toEqual([FIRST]);
  });

  it('stays put when already on the first or last item', async () => {
    const { list, enter, user } = setup();
    await enter();
    expect((await press(user, list, key(KeyboardKey.Home))).focusedId).toBe(FIRST);
    await press(user, list, key(KeyboardKey.End));
    expect((await press(user, list, key(KeyboardKey.End))).focusedId).toBe(LAST);
  });
});

describe('list: disabled items', () => {
  it('arrows skip a disabled item, which is never focused nor a tab stop', async () => {
    const [, , banana] = FRUIT_IDS;
    const { list, enter, user } = setup({ items: disableItems(FRUIT_ITEMS, [banana]) });
    await enter();
    await press(user, list, key(KeyboardKey.ArrowDown));
    const down = await press(user, list, key(KeyboardKey.ArrowDown));
    expect(down.focusedId).toBe(FRUIT_IDS[3]);
    const up = await press(user, list, key(KeyboardKey.ArrowUp));
    expect(up.focusedId).toBe(FRUIT_IDS[1]);
    expect(up.tabStopIds).not.toContain(banana);
  });

  it('puts the tab stop on the first enabled item and Home and End skip disabled ends', async () => {
    const items = disableItems(FRUIT_ITEMS, [FIRST, LAST]);
    const { list, user, enter } = setup({ items });
    expect(readCollection(list).tabStopIds).toEqual([FRUIT_IDS[1]]);
    await enter();
    expect(readCollection(list).focusedId).toBe(FRUIT_IDS[1]);
    expect((await press(user, list, key(KeyboardKey.End))).focusedId).toBe(
      FRUIT_IDS[FRUIT_IDS.length - 2],
    );
    expect((await press(user, list, key(KeyboardKey.Home))).focusedId).toBe(
      FRUIT_IDS[1],
    );
  });
});

describe('list: horizontal and right to left', () => {
  it('moves with Left and Right in a horizontal list and ignores Up and Down', async () => {
    const { list, enter, user } = setup({ layout: KeynavLayout.Horizontal });
    await enter();
    expect((await press(user, list, key(KeyboardKey.ArrowRight))).focusedId).toBe(
      FRUIT_IDS[1],
    );
    expect((await press(user, list, key(KeyboardKey.ArrowDown))).focusedId).toBe(
      FRUIT_IDS[1],
    );
    expect((await press(user, list, key(KeyboardKey.ArrowLeft))).focusedId).toBe(FIRST);
  });

  it('swaps Left and Right when the list reads right to left', async () => {
    const { list, enter, user } = setup({ layout: KeynavLayout.Horizontal, rtl: true });
    await enter();
    expect((await press(user, list, key(KeyboardKey.ArrowLeft))).focusedId).toBe(
      FRUIT_IDS[1],
    );
    expect((await press(user, list, key(KeyboardKey.ArrowRight))).focusedId).toBe(
      FIRST,
    );
  });
});
