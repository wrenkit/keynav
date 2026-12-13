import { act } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { KeyboardKey } from '@keys/KeyboardKey';
import { KeynavSelection, SelectionModel } from '@react';
import {
  chord,
  clickElement,
  expectFocusAt,
  expectSelection,
  KeyModifier,
  press,
  readCollection,
  type,
} from '../keyboardSession';
import { FRUIT_IDS, FRUIT_ITEMS, LISTBOX_LABEL, renderListbox } from '../fixtures';
import type { ListboxProps } from '../Listbox';
import {
  EDIT_FIELD_LABEL,
  EDIT_ITEM_ID,
  NON_TEXT_INPUT_TYPES,
  TEXT_INPUT_TYPES,
  TYPED_TEXT,
} from './constants';

const [APPLE, APRICOT, BANANA] = FRUIT_IDS;
const { ArrowDown, ArrowUp, Home, End, Enter, F2, ContextMenu, Escape } = KeyboardKey;

function setup(props: Partial<ListboxProps> = {}, inputType?: string) {
  const callbacks = { onActivate: vi.fn(), onRename: vi.fn(), onMenu: vi.fn() };
  const rendered = renderListbox({
    label: LISTBOX_LABEL,
    items: FRUIT_ITEMS,
    editField: { itemId: EDIT_ITEM_ID, label: EDIT_FIELD_LABEL, inputType },
    ...callbacks,
    ...props,
  });
  const field = rendered.list.querySelector<HTMLInputElement>('input');
  if (!field) throw new Error('The listbox rendered no edit field');
  return { ...rendered, ...callbacks, field };
}

/** Records, for each key, whether its default action was prevented when it reached the document. */
function watchPrevented(): Map<string, boolean[]> {
  const prevented = new Map<string, boolean[]>();
  const listener = (event: KeyboardEvent) => {
    prevented.set(event.key, [
      ...(prevented.get(event.key) ?? []),
      event.defaultPrevented,
    ]);
  };
  document.addEventListener('keydown', listener);
  cleanups.push(() => document.removeEventListener('keydown', listener));
  return prevented;
}

const cleanups: (() => void)[] = [];

afterEach(() => {
  cleanups.splice(0).forEach((cleanup) => cleanup());
});

describe('pause while editing: a text field inside an item', () => {
  it('lets the user type, spaces included, without moving focus or the tab stop', async () => {
    const { list, field, user, enter } = setup();
    await enter();
    await press(user, list, chord(ArrowDown));
    await clickElement(user, list, field);
    await type(user, list, TYPED_TEXT);
    expect(field).toHaveValue(TYPED_TEXT);
    expect(field).toHaveFocus();
    expect(readCollection(list).tabStopIds).toEqual([APRICOT]);
  });

  it.each([ArrowDown, ArrowUp, Home, End])('%s stays with the field', async (key) => {
    const { list, field, user, enter } = setup();
    await enter();
    await press(user, list, chord(ArrowDown));
    await clickElement(user, list, field);
    const snapshot = await press(user, list, chord(key));
    expect(field).toHaveFocus();
    expect(snapshot.focusedId).toBeNull();
    expect(snapshot.tabStopIds).toEqual([APRICOT]);
  });

  it('does not call the item callbacks for Enter, F2 or the menu key', async () => {
    const { list, field, user, enter, onActivate, onRename, onMenu } = setup();
    await enter();
    await press(user, list, chord(ArrowDown));
    await clickElement(user, list, field);
    await press(user, list, chord(Enter));
    await press(user, list, chord(F2));
    await press(user, list, chord(ContextMenu));
    expect(onActivate).not.toHaveBeenCalled();
    expect(onRename).not.toHaveBeenCalled();
    expect(onMenu).not.toHaveBeenCalled();
  });

  it('does not prevent the default action of the keys it ignores, so the field keeps its caret', async () => {
    const { list, field, user, enter } = setup();
    const prevented = watchPrevented();
    await enter();
    await press(user, list, chord(ArrowDown));
    await clickElement(user, list, field);
    prevented.clear();
    await press(user, list, chord(ArrowDown));
    await press(user, list, chord(Home));
    await press(user, list, chord(Enter));
    expect(prevented.get(ArrowDown)).toEqual([false]);
    expect(prevented.get(Home)).toEqual([false]);
    expect(prevented.get(Enter)).toEqual([false]);
  });

  it('does not feed the typeahead prefix while the user types', async () => {
    const { list, field, user, enter } = setup();
    await enter();
    await press(user, list, chord(ArrowDown));
    await clickElement(user, list, field);
    await type(user, list, 'b');
    act(() => {
      list.querySelector<HTMLElement>(`[data-item-id="${APRICOT}"]`)?.focus();
    });
    // A continued `bl` would find Blueberry. A fresh `l` finds nothing.
    expectFocusAt(await press(user, list, 'l'), APRICOT);
  });

  it('does not use the selection keys while editing', async () => {
    const { list, field, user, enter } = setup({
      selection: KeynavSelection.Multiple,
      selectionModel: SelectionModel.Toggle,
    });
    await enter();
    await press(user, list, chord(ArrowDown));
    // Focus moves the way the docs describe a rename: the app focuses its own field.
    act(() => field.focus());
    await press(user, list, ' ');
    expectSelection(await press(user, list, chord('a', KeyModifier.Control)), []);
    expectSelection(await press(user, list, chord(ArrowDown, KeyModifier.Shift)), []);
    expect(field).toHaveFocus();
  });

  it('never pauses Escape, which stays with the app', async () => {
    const { list, field, user, enter } = setup();
    const prevented = watchPrevented();
    await enter();
    await press(user, list, chord(ArrowDown));
    await clickElement(user, list, field);
    prevented.clear();
    await press(user, list, chord(Escape));
    expect(prevented.get(Escape)).toEqual([false]);
  });

  it('works again as soon as focus is back on an item', async () => {
    const { list, field, user, enter, onActivate } = setup();
    await enter();
    await press(user, list, chord(ArrowDown));
    await clickElement(user, list, field);
    await press(user, list, chord(ArrowDown));
    act(() => {
      list.querySelector<HTMLElement>(`[data-item-id="${APRICOT}"]`)?.focus();
    });
    expectFocusAt(await press(user, list, chord(ArrowDown)), BANANA);
    await press(user, list, chord(Enter));
    expect(onActivate).toHaveBeenCalledWith(BANANA);
  });
});

describe('pause while editing: input types', () => {
  it.each(TEXT_INPUT_TYPES)('pauses for an input of type %s', async (type) => {
    const { list, field, user, enter } = setup({}, type);
    await enter();
    await press(user, list, chord(ArrowDown));
    await clickElement(user, list, field);
    await press(user, list, chord(ArrowDown));
    expect(field).toHaveFocus();
  });

  it.each(NON_TEXT_INPUT_TYPES)(
    'does not pause for an input of type %s',
    async (type) => {
      const { list, field, user, enter } = setup({}, type);
      await enter();
      await press(user, list, chord(ArrowDown));
      await clickElement(user, list, field);
      expect(field).toHaveFocus();
      const snapshot = await press(user, list, chord(ArrowDown));
      expectFocusAt(snapshot, BANANA);
    },
  );
});

describe('pause while editing: the rest of the list', () => {
  it('keeps every other item reachable with the field present', async () => {
    const { list, user, enter } = setup();
    await enter();
    expectFocusAt(await press(user, list, chord(ArrowDown)), APRICOT);
    expectFocusAt(await press(user, list, chord(ArrowDown)), BANANA);
    expectFocusAt(await press(user, list, chord(Home)), APPLE);
  });
});
