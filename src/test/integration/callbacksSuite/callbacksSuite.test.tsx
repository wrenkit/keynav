import { afterEach, describe, expect, it, vi } from 'vitest';
import { KeyboardKey } from '@keys/KeyboardKey';
import { KeynavSelection } from '@react';
import {
  chord,
  click,
  expectFocusAt,
  expectSelection,
  KeyModifier,
  press,
} from '../keyboardSession';
import {
  disableItems,
  FRUIT_IDS,
  FRUIT_ITEMS,
  LISTBOX_LABEL,
  renderListbox,
} from '../fixtures';
import type { ListboxProps } from '../Listbox';
import { NUMPAD_ENTER } from './constants';

const [APPLE, APRICOT, BANANA] = FRUIT_IDS;
const { ArrowDown, Enter, F2, F10, ContextMenu } = KeyboardKey;
const { Shift, Control, Meta, Alt } = KeyModifier;

function setup(props: Partial<ListboxProps> = {}) {
  const callbacks = { onActivate: vi.fn(), onRename: vi.fn(), onMenu: vi.fn() };
  const rendered = renderListbox({
    label: LISTBOX_LABEL,
    items: FRUIT_ITEMS,
    ...callbacks,
    ...props,
  });
  return { ...rendered, ...callbacks };
}

/** Records whether a key's default action was prevented by the time it reached the document. */
function watchPrevented(key: string): boolean[] {
  const prevented: boolean[] = [];
  const listener = (event: KeyboardEvent) => {
    if (event.key === key) prevented.push(event.defaultPrevented);
  };
  document.addEventListener('keydown', listener);
  cleanups.push(() => document.removeEventListener('keydown', listener));
  return prevented;
}

const cleanups: (() => void)[] = [];

afterEach(() => {
  cleanups.splice(0).forEach((cleanup) => cleanup());
});

describe('callbacks: Enter activates', () => {
  it('calls onActivate once with the item that holds the tab stop, before any move', async () => {
    const { list, enter, user, onActivate } = setup();
    await enter();
    expectFocusAt(await press(user, list, chord(Enter)), APPLE);
    expect(onActivate).toHaveBeenCalledOnce();
    expect(onActivate).toHaveBeenCalledWith(APPLE);
  });

  it('calls it with the focused item after focus has moved', async () => {
    const { list, enter, user, onActivate } = setup();
    await enter();
    await press(user, list, chord(ArrowDown));
    await press(user, list, chord(ArrowDown));
    await press(user, list, chord(Enter));
    expect(onActivate).toHaveBeenLastCalledWith(BANANA);
  });

  it('treats the numeric keypad Enter the same, and ignores modifiers', async () => {
    const { list, enter, user, onActivate } = setup();
    await enter();
    await press(user, list, NUMPAD_ENTER);
    await press(user, list, chord(Enter, Shift));
    await press(user, list, chord(Enter, Control));
    await press(user, list, chord(Enter, Meta));
    await press(user, list, chord(Enter, Alt));
    expect(onActivate).toHaveBeenCalledTimes(5);
    expect(onActivate.mock.calls.every(([id]) => id === APPLE)).toBe(true);
  });

  it('is not triggered by the space bar', async () => {
    const { list, enter, user, onActivate } = setup();
    await enter();
    await press(user, list, ' ');
    expect(onActivate).not.toHaveBeenCalled();
  });

  it('never passes a disabled item: the first enabled item is the one activated', async () => {
    const { list, enter, user, onActivate } = setup({
      items: disableItems(FRUIT_ITEMS, [APPLE]),
    });
    await enter();
    await press(user, list, chord(Enter));
    expect(onActivate).toHaveBeenCalledWith(APRICOT);
    expect(onActivate).not.toHaveBeenCalledWith(APPLE);
  });
});

describe('callbacks: F2 renames and the menu keys open a menu', () => {
  it('F2 calls onRename with the focused item and nothing else', async () => {
    const { list, enter, user, onActivate, onRename, onMenu } = setup();
    await enter();
    await press(user, list, chord(ArrowDown));
    await press(user, list, chord(F2));
    await press(user, list, chord(F2, Shift));
    expect(onRename).toHaveBeenCalledTimes(2);
    expect(onRename).toHaveBeenCalledWith(APRICOT);
    expect(onActivate).not.toHaveBeenCalled();
    expect(onMenu).not.toHaveBeenCalled();
  });

  it('ContextMenu and Shift+F10 call onMenu with the focused item', async () => {
    const { list, enter, user, onMenu } = setup();
    await enter();
    await press(user, list, chord(ArrowDown));
    await press(user, list, chord(ContextMenu));
    await press(user, list, chord(F10, Shift));
    expect(onMenu).toHaveBeenCalledTimes(2);
    expect(onMenu.mock.calls).toEqual([[APRICOT], [APRICOT]]);
  });

  it('F10 alone, and Shift+F10 with Ctrl, Meta or Alt, are not menu keys', async () => {
    const { list, enter, user, onMenu } = setup();
    await enter();
    await press(user, list, chord(F10));
    await press(user, list, chord(F10, Shift, Control));
    await press(user, list, chord(F10, Shift, Meta));
    await press(user, list, chord(F10, Shift, Alt));
    expect(onMenu).not.toHaveBeenCalled();
  });
});

describe('callbacks: only with a callback', () => {
  it.each([
    [Enter, 'onActivate'],
    [F2, 'onRename'],
    [ContextMenu, 'onMenu'],
  ])('%s is left to the page when %s is not set', async (key, callback) => {
    const { list, enter, user } = setup({ [callback]: undefined });
    const prevented = watchPrevented(key);
    await enter();
    await press(user, list, chord(key));
    expect(prevented).toEqual([false]);
  });

  it('Enter is handled, and its default action prevented, when onActivate is set', async () => {
    const { list, enter, user } = setup();
    const prevented = watchPrevented(Enter);
    await enter();
    await press(user, list, chord(Enter));
    expect(prevented).toEqual([true]);
  });
});

describe('callbacks: separate from selection', () => {
  it('Enter activates without changing the selection, in multiple selection', async () => {
    const { list, enter, user, onActivate } = setup({
      selection: KeynavSelection.Multiple,
    });
    await enter();
    await press(user, list, chord(ArrowDown));
    const snapshot = await press(user, list, chord(Enter));
    expectSelection(snapshot, [APRICOT]);
    expect(onActivate).toHaveBeenCalledWith(APRICOT);
  });

  it('a click selects and does not activate', async () => {
    const { list, user, onActivate } = setup({ selection: KeynavSelection.Multiple });
    const snapshot = await click(user, list, BANANA);
    expectSelection(snapshot, [BANANA]);
    expect(onActivate).not.toHaveBeenCalled();
  });
});
