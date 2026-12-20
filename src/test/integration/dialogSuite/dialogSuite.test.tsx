import { act } from '@testing-library/react';
import { StrictMode, createElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { KeyboardKey } from '@keys/KeyboardKey';
import { KeynavSelection } from '@react';
import {
  chord,
  expectFocusAt,
  expectSelection,
  expectSingleTabStop,
  KeyModifier,
  press,
  readCollection,
  tab,
  type,
} from '../keyboardSession';
import {
  disableItems,
  FRUIT_IDS,
  FRUIT_ITEMS,
  LISTBOX_LABEL,
  renderDialogList,
} from '../fixtures';
import type { DialogListProps } from '../DialogList';
import { CLOSE_LABEL, DIALOG_LABEL, OPEN_LABEL, REOPEN_COUNT } from './constants';

const [APPLE, APRICOT, BANANA, BLUEBERRY] = FRUIT_IDS;
const { ArrowDown, Escape } = KeyboardKey;

function setup(props: Partial<DialogListProps> = {}, strict = false) {
  const onDismiss = vi.fn();
  const rendered = renderDialogList(
    {
      openLabel: OPEN_LABEL,
      dialogLabel: DIALOG_LABEL,
      closeLabel: CLOSE_LABEL,
      list: { label: LISTBOX_LABEL, items: FRUIT_ITEMS },
      onDismiss,
      ...props,
    },
    undefined,
    strict ? (element) => createElement(StrictMode, null, element) : undefined,
  );
  return { ...rendered, onDismiss };
}

type Rendered = ReturnType<typeof setup>;

async function open({ user, opener, getList }: Rendered): Promise<void> {
  await user.click(opener);
  expectSingleTabStop(getList());
}

/** Asserts that focus is inside the dialog, and not on one of the buttons outside it. */
function expectFocusInside({ getDialog, before, after, opener }: Rendered): void {
  const active = document.activeElement;
  expect(getDialog()).toContainElement(active as HTMLElement);
  expect([before, after, opener]).not.toContain(active);
}

describe('dialog: opening', () => {
  it('moves focus into the list, onto the one tab stop, when the dialog opens', async () => {
    const rendered = setup();
    expect(rendered.getDialog()).toBeNull();
    await open(rendered);
    expect(rendered.getDialog()).toBeInTheDocument();
    expectFocusAt(readCollection(rendered.getList()), APPLE);
  });

  it('starts on the first enabled item when the first is disabled', async () => {
    const rendered = setup({
      list: { label: LISTBOX_LABEL, items: disableItems(FRUIT_ITEMS, [APPLE]) },
    });
    await open(rendered);
    expectFocusAt(readCollection(rendered.getList()), APRICOT);
  });
});

describe('dialog: the list inside the trap', () => {
  it('arrows, Home, End and typeahead keep working, with one tab stop after every key', async () => {
    const rendered = setup();
    await open(rendered);
    const list = rendered.getList();
    const { user } = rendered;
    expectFocusAt(await press(user, list, chord(ArrowDown)), APRICOT);
    expectFocusAt(await press(user, list, chord(KeyboardKey.End)), FRUIT_IDS[5]);
    expectFocusAt(await press(user, list, chord(KeyboardKey.Home)), APPLE);
    expectFocusAt(await press(user, list, 'b'), BANANA);
    expectFocusAt(await press(user, list, 'l'), BLUEBERRY);
    expectFocusInside(rendered);
  });

  it('selection keys keep working inside the dialog', async () => {
    const rendered = setup({
      list: {
        label: LISTBOX_LABEL,
        items: FRUIT_ITEMS,
        selection: KeynavSelection.Multiple,
      },
    });
    await open(rendered);
    const list = rendered.getList();
    const { user } = rendered;
    expectSelection(await press(user, list, chord(ArrowDown, KeyModifier.Shift)), [
      APPLE,
      APRICOT,
    ]);
    expectSelection(
      await press(user, list, chord('a', KeyModifier.Control)),
      FRUIT_IDS,
    );
  });
});

describe('dialog: Tab and Shift+Tab stay inside', () => {
  it('Tab goes from the list to Close, then wraps back to the list tab stop', async () => {
    const rendered = setup();
    await open(rendered);
    const { user } = rendered;
    await press(user, rendered.getList(), chord(ArrowDown));
    await press(user, rendered.getList(), chord(ArrowDown));
    await tab(user, rendered.getList());
    expect(rendered.getClose()).toHaveFocus();
    await tab(user, rendered.getList());
    expectFocusAt(readCollection(rendered.getList()), BANANA);
    expectFocusInside(rendered);
  });

  it('Shift+Tab goes from the list back to Close, wrapping the other way', async () => {
    const rendered = setup();
    await open(rendered);
    const { user } = rendered;
    await tab(user, rendered.getList(), true);
    expect(rendered.getClose()).toHaveFocus();
    await tab(user, rendered.getList(), true);
    expectFocusAt(readCollection(rendered.getList()), APPLE);
  });

  it('never reaches the buttons outside the dialog however many times Tab is pressed', async () => {
    const rendered = setup();
    await open(rendered);
    const { user } = rendered;
    for (let step = 0; step < FRUIT_IDS.length; step += 1) {
      await tab(user, rendered.getList());
      expectFocusInside(rendered);
    }
    for (let step = 0; step < FRUIT_IDS.length; step += 1) {
      await tab(user, rendered.getList(), true);
      expectFocusInside(rendered);
    }
  });
});

describe('dialog: Escape', () => {
  it('closes the dialog from the list and gives focus back to the opener', async () => {
    const rendered = setup();
    await open(rendered);
    await press(rendered.user, rendered.getList(), chord(ArrowDown));
    await rendered.user.keyboard(chord(Escape));
    expect(rendered.onDismiss).toHaveBeenCalledOnce();
    expect(rendered.getDialog()).toBeNull();
    expect(rendered.opener).toHaveFocus();
  });

  it('closes the dialog from the Close button too', async () => {
    const rendered = setup();
    await open(rendered);
    await tab(rendered.user, rendered.getList());
    expect(rendered.getClose()).toHaveFocus();
    await rendered.user.keyboard(chord(Escape));
    expect(rendered.getDialog()).toBeNull();
    expect(rendered.opener).toHaveFocus();
  });

  it('closes the dialog while the user is typing in a field inside an item', async () => {
    const rendered = setup({
      list: {
        label: LISTBOX_LABEL,
        items: FRUIT_ITEMS,
        editField: { itemId: APRICOT, label: 'Rename' },
      },
    });
    await open(rendered);
    const field = rendered.getList().querySelector('input') as HTMLInputElement;
    act(() => field.focus());
    await type(rendered.user, rendered.getList(), 'x');
    expect(field).toHaveValue('x');
    await rendered.user.keyboard(chord(Escape));
    expect(rendered.onDismiss).toHaveBeenCalledOnce();
    expect(rendered.getDialog()).toBeNull();
  });

  it('calls onDismiss once per Escape and does nothing for other keys', async () => {
    const rendered = setup();
    await open(rendered);
    await press(rendered.user, rendered.getList(), chord(ArrowDown));
    await tab(rendered.user, rendered.getList());
    expect(rendered.onDismiss).not.toHaveBeenCalled();
    expect(rendered.getDialog()).toBeInTheDocument();
  });

  it('does not return focus to the opener when returnFocus is false', async () => {
    const rendered = setup({ returnFocus: false });
    await open(rendered);
    await rendered.user.keyboard(chord(Escape));
    expect(rendered.getDialog()).toBeNull();
    expect(rendered.opener).not.toHaveFocus();
  });
});

describe('dialog: Escape when the app keeps the dialog open', () => {
  it('leaves the trap active and the list with one tab stop after every key', async () => {
    const rendered = setup({ keepOpenOnDismiss: true });
    await open(rendered);
    const { user } = rendered;
    const list = rendered.getList();
    await press(user, list, chord(ArrowDown));
    expectFocusAt(await press(user, list, chord(Escape)), APRICOT);
    expect(rendered.onDismiss).toHaveBeenCalledOnce();
    expect(rendered.getDialog()).toBeInTheDocument();
    // The trap did not deactivate itself, so Tab still wraps inside.
    await tab(user, list);
    expect(rendered.getClose()).toHaveFocus();
    await tab(user, list);
    expectFocusAt(readCollection(list), APRICOT);
    await press(user, list, chord(Escape));
    expect(rendered.onDismiss).toHaveBeenCalledTimes(2);
  });
});

describe('dialog: opening again', () => {
  it('each time starts on the first item and traps and dismisses again', async () => {
    const rendered = setup();
    for (let round = 0; round < REOPEN_COUNT; round += 1) {
      await open(rendered);
      expectFocusAt(readCollection(rendered.getList()), APPLE);
      await press(rendered.user, rendered.getList(), chord(ArrowDown));
      await tab(rendered.user, rendered.getList());
      await tab(rendered.user, rendered.getList());
      expectFocusInside(rendered);
      await rendered.user.keyboard(chord(Escape));
      expect(rendered.getDialog()).toBeNull();
      expect(rendered.opener).toHaveFocus();
    }
    expect(rendered.onDismiss).toHaveBeenCalledTimes(REOPEN_COUNT);
  });
});

describe('dialog: under Strict Mode', () => {
  it('traps Tab, dismisses once per Escape and returns focus, as without it', async () => {
    const rendered = setup({}, true);
    await open(rendered);
    expectFocusAt(readCollection(rendered.getList()), APPLE);
    await tab(rendered.user, rendered.getList());
    expect(rendered.getClose()).toHaveFocus();
    await tab(rendered.user, rendered.getList());
    expectFocusAt(readCollection(rendered.getList()), APPLE);
    await rendered.user.keyboard(chord(Escape));
    expect(rendered.onDismiss).toHaveBeenCalledOnce();
    expect(rendered.getDialog()).toBeNull();
    expect(rendered.opener).toHaveFocus();
  });
});
