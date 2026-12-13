import { act } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { KeyboardKey } from '@keys/KeyboardKey';
import { KeynavSelection } from '@react';
import {
  chord,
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
import {
  DEFAULT_TYPEAHEAD_TIMEOUT_MS,
  HALF,
  SHORT_TYPEAHEAD_TIMEOUT_MS,
  SPACED_ITEMS,
  TIMEOUT_MARGIN_MS,
} from './constants';

const [APPLE, APRICOT, BANANA, BLUEBERRY, CHERRY, DATE] = FRUIT_IDS;

function setup(props: Partial<ListboxProps> = {}, fakeTimers = false) {
  return renderListbox(
    { label: LISTBOX_LABEL, items: FRUIT_ITEMS, ...props },
    fakeTimers ? { advanceTimers: vi.advanceTimersByTime } : undefined,
  );
}

afterEach(() => {
  vi.useRealTimers();
});

describe('typeahead: matching', () => {
  it.each([
    ['c', CHERRY],
    ['d', DATE],
    ['a', APRICOT],
  ])(
    '%s moves focus, and the tab stop, to the next item that starts with it',
    async (letter, id) => {
      const { list, user, enter } = setup();
      await enter();
      expectFocusAt(await press(user, list, letter), id);
    },
  );

  it('matches the case of neither the item nor the key', async () => {
    const { list, user, enter } = setup();
    await enter();
    expectFocusAt(await press(user, list, chord('B', KeyModifier.Shift)), BANANA);
  });

  it('keeps narrowing while keys come in quickly: b, then l, finds blueberry', async () => {
    const { list, user, enter } = setup();
    await enter();
    expectFocusAt(await press(user, list, 'b'), BANANA);
    expectFocusAt(await press(user, list, 'l'), BLUEBERRY);
  });

  it('repeating one letter cycles through the items that start with it, and wraps', async () => {
    const { list, user, enter } = setup();
    await enter();
    expectFocusAt(await press(user, list, 'a'), APRICOT);
    expectFocusAt(await press(user, list, 'a'), APPLE);
    expectFocusAt(await press(user, list, 'a'), APRICOT);
  });

  it('stays on the focused item when nothing starts with the letters', async () => {
    const { list, user, enter } = setup();
    await enter();
    await press(user, list, chord(KeyboardKey.ArrowDown));
    expectFocusAt(await press(user, list, 'z'), APRICOT);
  });

  it('skips a disabled item', async () => {
    const { list, user, enter } = setup({ items: disableItems(FRUIT_ITEMS, [BANANA]) });
    await enter();
    expectFocusAt(await press(user, list, 'b'), BLUEBERRY);
  });

  it('continues a prefix through the space bar', async () => {
    const { list, user, enter } = setup({ items: SPACED_ITEMS });
    await enter();
    await press(user, list, 'b');
    await press(user, list, 'l');
    await press(user, list, 'u');
    await press(user, list, 'e');
    const spaced = await press(user, list, ' ');
    expectFocusAt(spaced, SPACED_ITEMS[1].id);
    expectFocusAt(await press(user, list, 'p'), SPACED_ITEMS[2].id);
  });

  it('does not treat Ctrl+letter as typeahead', async () => {
    const { list, user, enter } = setup();
    await enter();
    expectFocusAt(await press(user, list, chord('c', KeyModifier.Control)), APPLE);
  });
});

describe('typeahead: the pause', () => {
  it('starts a new prefix after the default pause', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { list, user, enter } = setup({}, true);
    await enter();
    await press(user, list, 'b');
    await act(() =>
      vi.advanceTimersByTimeAsync(DEFAULT_TYPEAHEAD_TIMEOUT_MS + TIMEOUT_MARGIN_MS),
    );
    // A fresh `l` finds nothing, where a continued `bl` would have found blueberry.
    expectFocusAt(await press(user, list, 'l'), BANANA);
  });

  it('keeps the prefix before the pause ends', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { list, user, enter } = setup({}, true);
    await enter();
    await press(user, list, 'b');
    await act(() => vi.advanceTimersByTimeAsync(DEFAULT_TYPEAHEAD_TIMEOUT_MS / HALF));
    expectFocusAt(await press(user, list, 'l'), BLUEBERRY);
  });

  it('honors typeahead.timeoutMs', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { list, user, enter } = setup(
      { typeahead: { timeoutMs: SHORT_TYPEAHEAD_TIMEOUT_MS } },
      true,
    );
    await enter();
    await press(user, list, 'b');
    await act(() =>
      vi.advanceTimersByTimeAsync(SHORT_TYPEAHEAD_TIMEOUT_MS + TIMEOUT_MARGIN_MS),
    );
    expectFocusAt(await press(user, list, 'l'), BANANA);
  });
});

describe('typeahead: off', () => {
  it('moves nothing when typeahead is false', async () => {
    const { list, user, enter } = setup({ typeahead: false });
    await enter();
    expectFocusAt(await press(user, list, 'c'), APPLE);
    expect(readCollection(list).focusedId).toBe(APPLE);
  });
});

describe('typeahead: with selection', () => {
  it('a match replaces the selection with the item it focuses', async () => {
    const { list, user, enter } = setup({ selection: KeynavSelection.Multiple });
    await enter();
    await press(user, list, chord(KeyboardKey.ArrowDown, KeyModifier.Shift));
    expectSelection(
      await press(user, list, chord(KeyboardKey.ArrowDown, KeyModifier.Shift)),
      [APPLE, APRICOT, BANANA],
    );
    const snapshot = await press(user, list, 'c');
    expectFocusAt(snapshot, CHERRY);
    expectSelection(snapshot, [CHERRY]);
  });
});
