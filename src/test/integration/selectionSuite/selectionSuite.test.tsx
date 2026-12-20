import { afterEach, describe, expect, it, vi } from 'vitest';
import { KeyboardKey } from '@keys/KeyboardKey';
import { KeynavSelection, SelectionModel } from '@react';
import {
  chord,
  click,
  clickWith,
  expectFocusAt,
  expectSelection,
  KeyModifier,
  press,
  readCollection,
} from '../keyboardSession';
import {
  disableItems,
  FRUIT_IDS,
  FRUIT_ITEMS,
  LISTBOX_LABEL,
  renderListbox,
} from '../fixtures';
import type { ListboxProps } from '../Listbox';
import { MAC_PLATFORM, OTHER_PLATFORM, SPACE } from './constants';

const [APPLE, APRICOT, BANANA, BLUEBERRY, CHERRY, DATE] = FRUIT_IDS;
const { ArrowDown, ArrowUp, Home, End } = KeyboardKey;
const { Shift, Control, Meta } = KeyModifier;

function setup(props: Partial<ListboxProps> = {}) {
  return renderListbox({
    label: LISTBOX_LABEL,
    items: FRUIT_ITEMS,
    selection: KeynavSelection.Multiple,
    ...props,
  });
}

function usePlatform(platform: string) {
  vi.spyOn(window.navigator, 'platform', 'get').mockReturnValue(platform);
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('selection: arrows replace the selection', () => {
  it('starts with every item carrying aria-selected and none selected', () => {
    const { list } = setup();
    expectSelection(readCollection(list), []);
  });

  it('shows defaultSelectedIds before any key', () => {
    const { list } = setup({ defaultSelectedIds: [BANANA, DATE] });
    expectSelection(readCollection(list), [BANANA, DATE]);
  });

  it('an arrow moves focus and selects only the focused item', async () => {
    const { list, enter, user } = setup();
    await enter();
    for (const id of [APRICOT, BANANA]) {
      const snapshot = await press(user, list, chord(ArrowDown));
      expectFocusAt(snapshot, id);
      expectSelection(snapshot, [id]);
    }
    const up = await press(user, list, chord(ArrowUp));
    expectFocusAt(up, APRICOT);
    expectSelection(up, [APRICOT]);
  });

  it('Home and End move focus and select only the item they reach', async () => {
    const { list, enter, user } = setup();
    await enter();
    const end = await press(user, list, chord(End));
    expectFocusAt(end, DATE);
    expectSelection(end, [DATE]);
    const home = await press(user, list, chord(Home));
    expectFocusAt(home, APPLE);
    expectSelection(home, [APPLE]);
  });

  it('plain Space changes nothing in the replace model', async () => {
    const { list, enter, user } = setup();
    await enter();
    await press(user, list, chord(ArrowDown));
    const snapshot = await press(user, list, SPACE);
    expectFocusAt(snapshot, APRICOT);
    expectSelection(snapshot, [APRICOT]);
  });
});

describe('selection: Shift+Arrow range', () => {
  it('extends from the item focus moved from, and shrinks back with the opposite arrow', async () => {
    const { list, enter, user } = setup();
    await enter();
    const first = await press(user, list, chord(ArrowDown, Shift));
    expectFocusAt(first, APRICOT);
    expectSelection(first, [APPLE, APRICOT]);
    expectSelection(await press(user, list, chord(ArrowDown, Shift)), [
      APPLE,
      APRICOT,
      BANANA,
    ]);
    const back = await press(user, list, chord(ArrowUp, Shift));
    expectFocusAt(back, APRICOT);
    expectSelection(back, [APPLE, APRICOT]);
  });

  it('a plain move sets the anchor, and a range going up still reads in list order', async () => {
    const { list, enter, user } = setup();
    await enter();
    await press(user, list, chord(End));
    await press(user, list, chord(ArrowUp));
    await press(user, list, chord(ArrowUp));
    // Anchor is Blueberry; Shift+Up twice selects it with the two items above.
    await press(user, list, chord(ArrowUp, Shift));
    const range = await press(user, list, chord(ArrowUp, Shift));
    expectFocusAt(range, APRICOT);
    expectSelection(range, [APRICOT, BANANA, BLUEBERRY]);
  });

  it('Shift+End and Shift+Home select to the ends', async () => {
    const { list, enter, user } = setup();
    await enter();
    await press(user, list, chord(ArrowDown));
    await press(user, list, chord(ArrowDown));
    const toEnd = await press(user, list, chord(End, Shift));
    expectFocusAt(toEnd, DATE);
    expectSelection(toEnd, [BANANA, BLUEBERRY, CHERRY, DATE]);
    const toHome = await press(user, list, chord(Home, Shift));
    expectFocusAt(toHome, APPLE);
    expectSelection(toHome, [APPLE, APRICOT, BANANA]);
  });

  it('never selects a disabled item inside the range', async () => {
    const { list, enter, user } = setup({ items: disableItems(FRUIT_ITEMS, [BANANA]) });
    await enter();
    await press(user, list, chord(ArrowDown, Shift));
    const snapshot = await press(user, list, chord(ArrowDown, Shift));
    expectFocusAt(snapshot, BLUEBERRY);
    expectSelection(snapshot, [APPLE, APRICOT, BLUEBERRY]);
  });

  it('stays on the last item and keeps the range when Shift+Down has nowhere to go', async () => {
    const { list, enter, user } = setup();
    await enter();
    await press(user, list, chord(ArrowDown));
    await press(user, list, chord(End, Shift));
    const snapshot = await press(user, list, chord(ArrowDown, Shift));
    expectFocusAt(snapshot, DATE);
    expectSelection(snapshot, [APRICOT, BANANA, BLUEBERRY, CHERRY, DATE]);
  });
});

describe('selection: Ctrl toggle', () => {
  it('Ctrl+Arrow moves focus only and keeps the selection', async () => {
    const { list, enter, user } = setup();
    await enter();
    await press(user, list, chord(ArrowDown));
    for (const id of [BANANA, BLUEBERRY]) {
      const snapshot = await press(user, list, chord(ArrowDown, Control));
      expectFocusAt(snapshot, id);
      expectSelection(snapshot, [APRICOT]);
    }
    expectFocusAt(await press(user, list, chord(End, Control)), DATE);
    expectFocusAt(await press(user, list, chord(Home, Control)), APPLE);
  });

  it('Ctrl+Space picks and unpicks items one by one, in list order', async () => {
    const { list, enter, user } = setup();
    await enter();
    await press(user, list, chord(ArrowDown));
    await press(user, list, chord(ArrowDown, Control));
    expectSelection(await press(user, list, chord(SPACE, Control)), [APRICOT, BANANA]);
    await press(user, list, chord(ArrowDown, Control));
    await press(user, list, chord(ArrowDown, Control));
    expectSelection(await press(user, list, chord(SPACE, Control)), [
      APRICOT,
      BANANA,
      CHERRY,
    ]);
    await press(user, list, chord(ArrowUp, Control));
    await press(user, list, chord(ArrowUp, Control));
    const off = await press(user, list, chord(SPACE, Control));
    expectFocusAt(off, BANANA);
    expectSelection(off, [APRICOT, CHERRY]);
  });

  it('Shift+Space toggles in the replace model', async () => {
    const { list, enter, user } = setup();
    await enter();
    expectSelection(await press(user, list, chord(SPACE, Shift)), [APPLE]);
    expectSelection(await press(user, list, chord(SPACE, Shift)), []);
  });

  it('a toggled item becomes the anchor of the next Shift+Arrow range', async () => {
    const { list, enter, user } = setup();
    await enter();
    await press(user, list, chord(ArrowDown, Control));
    await press(user, list, chord(ArrowDown, Control));
    await press(user, list, chord(SPACE, Control));
    const snapshot = await press(user, list, chord(ArrowDown, Shift));
    expectFocusAt(snapshot, BLUEBERRY);
    expectSelection(snapshot, [BANANA, BLUEBERRY]);
  });

  it('Ctrl+A selects every enabled item and leaves focus where it is', async () => {
    const { list, enter, user } = setup({ items: disableItems(FRUIT_ITEMS, [CHERRY]) });
    await enter();
    await press(user, list, chord(ArrowDown));
    const snapshot = await press(user, list, chord('a', Control));
    expectFocusAt(snapshot, APRICOT);
    expectSelection(snapshot, [APPLE, APRICOT, BANANA, BLUEBERRY, DATE]);
  });
});

describe('selection: Cmd on macOS and Ctrl elsewhere', () => {
  it('on macOS Meta+Arrow moves focus only and Meta+Space toggles', async () => {
    usePlatform(MAC_PLATFORM);
    const { list, enter, user } = setup();
    await enter();
    await press(user, list, chord(ArrowDown));
    expectSelection(await press(user, list, chord(ArrowDown, Meta)), [APRICOT]);
    expectSelection(await press(user, list, chord(SPACE, Meta)), [APRICOT, BANANA]);
  });

  it('on macOS Ctrl+Arrow is a plain move that replaces the selection', async () => {
    usePlatform(MAC_PLATFORM);
    const { list, enter, user } = setup();
    await enter();
    await press(user, list, chord(ArrowDown));
    const snapshot = await press(user, list, chord(ArrowDown, Control));
    expectFocusAt(snapshot, BANANA);
    expectSelection(snapshot, [BANANA]);
  });

  it('on macOS Cmd+A selects all and Ctrl+A does not', async () => {
    usePlatform(MAC_PLATFORM);
    const { list, enter, user } = setup();
    await enter();
    expectSelection(await press(user, list, chord('a', Control)), []);
    expectSelection(await press(user, list, chord('a', Meta)), FRUIT_IDS);
  });

  it('elsewhere Meta+Arrow is a plain move that replaces the selection', async () => {
    usePlatform(OTHER_PLATFORM);
    const { list, enter, user } = setup();
    await enter();
    await press(user, list, chord(ArrowDown));
    const snapshot = await press(user, list, chord(ArrowDown, Meta));
    expectFocusAt(snapshot, BANANA);
    expectSelection(snapshot, [BANANA]);
  });
});

describe('selection: clicks', () => {
  it('a click selects only that item and moves focus and the tab stop to it', async () => {
    const { list, user } = setup({ defaultSelectedIds: [APPLE, APRICOT] });
    const snapshot = await click(user, list, CHERRY);
    expectFocusAt(snapshot, CHERRY);
    expectSelection(snapshot, [CHERRY]);
  });

  it('a Ctrl click toggles, and a Shift click selects the range from the anchor', async () => {
    const { list, user } = setup();
    await click(user, list, APRICOT);
    expectSelection(await clickWith(user, list, BLUEBERRY, Control), [
      APRICOT,
      BLUEBERRY,
    ]);
    const range = await clickWith(user, list, DATE, Shift);
    expectFocusAt(range, DATE);
    expectSelection(range, [BLUEBERRY, CHERRY, DATE]);
    expectSelection(await clickWith(user, list, CHERRY, Control), [BLUEBERRY, DATE]);
  });

  it('the toggle modifier wins over Shift on a click', async () => {
    const { list, user } = setup();
    await click(user, list, APPLE);
    const snapshot = await clickWith(user, list, BANANA, Control, Shift);
    expectSelection(snapshot, [APPLE, BANANA]);
  });

  it('on macOS a Cmd click toggles', async () => {
    usePlatform(MAC_PLATFORM);
    const { list, user } = setup();
    await click(user, list, APPLE);
    expectSelection(await clickWith(user, list, BANANA, Meta), [APPLE, BANANA]);
  });

  it('keys continue from the clicked item', async () => {
    const { list, user } = setup();
    await click(user, list, BANANA);
    const snapshot = await press(user, list, chord(ArrowDown));
    expectFocusAt(snapshot, BLUEBERRY);
    expectSelection(snapshot, [BLUEBERRY]);
  });
});

describe('selection: toggle model', () => {
  const toggleModel = { selectionModel: SelectionModel.Toggle };

  it('arrows move focus without selecting, and Space toggles one item at a time', async () => {
    const { list, enter, user } = setup(toggleModel);
    await enter();
    expectSelection(await press(user, list, chord(ArrowDown)), []);
    expectSelection(await press(user, list, SPACE), [APRICOT]);
    expectSelection(await press(user, list, chord(ArrowDown)), [APRICOT]);
    const second = await press(user, list, SPACE);
    expectFocusAt(second, BANANA);
    expectSelection(second, [APRICOT, BANANA]);
    expectSelection(await press(user, list, SPACE), [APRICOT]);
  });

  it('Shift+Arrow still selects a range, and Shift+Space selects to the focused item', async () => {
    const { list, enter, user } = setup(toggleModel);
    await enter();
    expectSelection(await press(user, list, chord(ArrowDown, Shift)), [APPLE, APRICOT]);
    await press(user, list, chord(ArrowDown));
    await press(user, list, SPACE);
    await press(user, list, chord(ArrowDown));
    await press(user, list, chord(ArrowDown));
    expectSelection(await press(user, list, chord(SPACE, Shift)), [
      BANANA,
      BLUEBERRY,
      CHERRY,
    ]);
  });

  it('Ctrl+A selects nothing', async () => {
    const { list, enter, user } = setup(toggleModel);
    await enter();
    expectSelection(await press(user, list, chord('a', Control)), []);
  });
});

describe('selection: single selection', () => {
  it('holds one item, which follows focus by default', async () => {
    const { list, enter, user } = setup({ selection: KeynavSelection.Single });
    await enter();
    expectSelection(await press(user, list, chord(ArrowDown)), [APRICOT]);
    expectSelection(await press(user, list, chord(End)), [DATE]);
    expectSelection(await press(user, list, chord(ArrowDown, Shift)), [DATE]);
  });

  it('Ctrl+A selects nothing in single selection', async () => {
    const { list, enter, user } = setup({ selection: KeynavSelection.Single });
    await enter();
    await press(user, list, chord(ArrowDown));
    expectSelection(await press(user, list, chord('a', Control)), [APRICOT]);
  });

  it('keeps the selection where it is when selectionFollowsFocus is off', async () => {
    const { list, enter, user } = setup({
      selection: KeynavSelection.Single,
      selectionFollowsFocus: false,
      defaultSelectedIds: [DATE],
    });
    await enter();
    const snapshot = await press(user, list, chord(ArrowDown));
    expectFocusAt(snapshot, APRICOT);
    expectSelection(snapshot, [DATE]);
    expectSelection(await click(user, list, BANANA), [BANANA]);
  });
});

describe('selection: controlled', () => {
  it('reports the new selection and shows it only once the parent passes it back', async () => {
    const onSelectedIdsChange = vi.fn();
    const { list, enter, user } = setup({
      selectedIds: [DATE],
      onSelectedIdsChange,
    });
    await enter();
    const snapshot = await press(user, list, chord(ArrowDown, Shift));
    expectFocusAt(snapshot, APRICOT);
    expectSelection(snapshot, [DATE]);
    expect(onSelectedIdsChange).toHaveBeenLastCalledWith([APPLE, APRICOT]);
  });
});
