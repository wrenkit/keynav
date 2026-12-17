import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { KeyboardKey } from '@keys/KeyboardKey';
import { ITEM_ID_ATTRIBUTE } from './constants';
import { KeyModifier } from './enums';
import {
  chord,
  click,
  clickElement,
  clickWith,
  expectFocusAt,
  expectSelection,
  expectSingleTabStop,
  press,
  readCollection,
  tab,
  type,
} from './utils';

function render(html: string): HTMLElement {
  const container = document.createElement('div');
  container.innerHTML = html;
  document.body.append(container);
  return container;
}

function item(id: string, attributes = ''): string {
  return `<button ${ITEM_ID_ATTRIBUTE}="${id}" ${attributes}>${id}</button>`;
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('readCollection', () => {
  it('reads ids in document order and ignores elements that are not items', () => {
    const container = render(`${item('a')}<button>other</button>${item('b')}`);
    expect(readCollection(container).ids).toEqual(['a', 'b']);
  });

  it('reads the tab stops from tabIndex', () => {
    const container = render(
      `${item('a', 'tabindex="-1"')}${item('b', 'tabindex="0"')}`,
    );
    expect(readCollection(container).tabStopIds).toEqual(['b']);
  });

  it('reads the item that has DOM focus, or null when focus is elsewhere', () => {
    const container = render(`${item('a')}${item('b')}<input />`);
    expect(readCollection(container).focusedId).toBeNull();
    container.querySelectorAll('button')[1].focus();
    expect(readCollection(container).focusedId).toBe('b');
    container.querySelector('input')?.focus();
    expect(readCollection(container).focusedId).toBeNull();
  });

  it('reads aria-selected, and tells an unselected item from one that cannot be selected', () => {
    const container = render(
      `${item('a', 'aria-selected="true"')}${item('b', 'aria-selected="false"')}${item('c')}`,
    );
    const snapshot = readCollection(container);
    expect(snapshot.selectedIds).toEqual(['a']);
    expect(snapshot.selectableIds).toEqual(['a', 'b']);
  });

  it('reads an empty collection', () => {
    expect(readCollection(render(''))).toEqual({
      ids: [],
      focusedId: null,
      tabStopIds: [],
      selectedIds: [],
      selectableIds: [],
    });
  });
});

describe('expectSingleTabStop', () => {
  it('returns the snapshot when exactly one item has tabIndex 0', () => {
    const container = render(
      `${item('a', 'tabindex="0"')}${item('b', 'tabindex="-1"')}`,
    );
    expect(expectSingleTabStop(container).tabStopIds).toEqual(['a']);
  });

  it('fails when no item is in the tab order', () => {
    const container = render(`${item('a', 'tabindex="-1"')}`);
    expect(() => expectSingleTabStop(container)).toThrow();
  });

  it('fails when two items are in the tab order', () => {
    const container = render(
      `${item('a', 'tabindex="0"')}${item('b', 'tabindex="0"')}`,
    );
    expect(() => expectSingleTabStop(container)).toThrow();
  });
});

describe('press', () => {
  it('sends the keys, then returns the snapshot of the collection', async () => {
    const container = render(
      `${item('a', 'tabindex="0"')}${item('b', 'tabindex="-1"')}`,
    );
    const user = userEvent.setup();
    container.querySelectorAll('button')[0].focus();
    const keydown = vi.fn();
    container.addEventListener('keydown', keydown);
    const snapshot = await press(user, container, `{${KeyboardKey.ArrowDown}}`);
    expect(keydown).toHaveBeenCalledOnce();
    expect(snapshot.focusedId).toBe('a');
  });

  it('fails after the key when the collection has no single tab stop', async () => {
    const container = render(
      `${item('a', 'tabindex="0"')}${item('b', 'tabindex="-1"')}`,
    );
    const user = userEvent.setup();
    container.querySelectorAll('button')[0].focus();
    container.addEventListener('keydown', () => {
      container.querySelectorAll('button')[1].tabIndex = 0;
    });
    await expect(
      press(user, container, `{${KeyboardKey.ArrowDown}}`),
    ).rejects.toThrow();
  });
});

describe('click', () => {
  it('clicks the item and then asserts the single tab stop', async () => {
    const container = render(
      `${item('a', 'tabindex="0"')}${item('b', 'tabindex="-1"')}`,
    );
    const user = userEvent.setup();
    const onClick = vi.fn();
    container.addEventListener('click', onClick);
    const snapshot = await click(user, container, 'b');
    expect(onClick).toHaveBeenCalledOnce();
    expect(snapshot.focusedId).toBe('b');
  });

  it('fails when the id is not in the collection', async () => {
    const container = render(item('a', 'tabindex="0"'));
    await expect(click(userEvent.setup(), container, 'missing')).rejects.toThrow();
  });

  it('fails after the click when the collection has no single tab stop', async () => {
    const container = render(`${item('a', 'tabindex="-1"')}`);
    await expect(click(userEvent.setup(), container, 'a')).rejects.toThrow();
  });
});

describe('chord', () => {
  it('holds one modifier around a named key', () => {
    expect(chord(KeyboardKey.ArrowDown, KeyModifier.Shift)).toBe(
      '{Shift>}{ArrowDown}{/Shift}',
    );
  });

  it('holds several modifiers and releases them in the reverse order', () => {
    expect(chord(KeyboardKey.Home, KeyModifier.Control, KeyModifier.Shift)).toBe(
      '{Control>}{Shift>}{Home}{/Shift}{/Control}',
    );
  });

  it('writes a single character as itself, not as a named key', () => {
    expect(chord('a', KeyModifier.Meta)).toBe('{Meta>}a{/Meta}');
    expect(chord(' ', KeyModifier.Control)).toBe('{Control>} {/Control}');
  });

  it('sends the modifier with the key, which the page sees on the event', async () => {
    const container = render(item('a', 'tabindex="0"'));
    container.querySelector('button')?.focus();
    const seen: boolean[] = [];
    container.addEventListener('keydown', (event) => {
      if (event.key === KeyboardKey.ArrowDown) seen.push(event.shiftKey);
    });
    await userEvent.setup().keyboard(chord(KeyboardKey.ArrowDown, KeyModifier.Shift));
    expect(seen).toEqual([true]);
  });
});

describe('expectFocusAt', () => {
  it('passes when focus and the tab stop are on the item', () => {
    const container = render(
      `${item('a', 'tabindex="0"')}${item('b', 'tabindex="-1"')}`,
    );
    container.querySelectorAll('button')[0].focus();
    expect(() => expectFocusAt(readCollection(container), 'a')).not.toThrow();
  });

  it('fails when focus is on the item but the tab stop is not', () => {
    const container = render(
      `${item('a', 'tabindex="0"')}${item('b', 'tabindex="-1"')}`,
    );
    container.querySelectorAll('button')[1].focus();
    expect(() => expectFocusAt(readCollection(container), 'b')).toThrow();
  });

  it('fails when the tab stop is on the item but focus is elsewhere', () => {
    const container = render(
      `${item('a', 'tabindex="0"')}${item('b', 'tabindex="-1"')}`,
    );
    expect(() => expectFocusAt(readCollection(container), 'a')).toThrow();
  });
});

describe('expectSelection', () => {
  const selected = `${item('a', 'aria-selected="true"')}${item('b', 'aria-selected="false"')}`;

  it('passes when every item has aria-selected and the selected ids match', () => {
    expect(() =>
      expectSelection(readCollection(render(selected)), ['a']),
    ).not.toThrow();
  });

  it('fails when the selected ids differ', () => {
    expect(() => expectSelection(readCollection(render(selected)), ['b'])).toThrow();
  });

  it('fails when an item has no aria-selected at all', () => {
    const container = render(`${item('a', 'aria-selected="true"')}${item('b')}`);
    expect(() => expectSelection(readCollection(container), ['a'])).toThrow();
  });
});

describe('clickWith', () => {
  it('holds the modifiers for the click and releases them after', async () => {
    const container = render(
      `${item('a', 'tabindex="0"')}${item('b', 'tabindex="-1"')}`,
    );
    const user = userEvent.setup();
    const seen: { ctrl: boolean; shift: boolean }[] = [];
    container.addEventListener('click', (event) => {
      seen.push({ ctrl: event.ctrlKey, shift: event.shiftKey });
    });
    await clickWith(user, container, 'b', KeyModifier.Control, KeyModifier.Shift);
    await click(user, container, 'a');
    expect(seen).toEqual([
      { ctrl: true, shift: true },
      { ctrl: false, shift: false },
    ]);
  });

  it('releases the modifiers even when the click fails', async () => {
    const container = render(item('a', 'tabindex="0"'));
    const user = userEvent.setup();
    const seen: boolean[] = [];
    container.addEventListener('click', (event) => seen.push(event.shiftKey));
    await expect(
      clickWith(user, container, 'missing', KeyModifier.Shift),
    ).rejects.toThrow();
    await click(user, container, 'a');
    expect(seen).toEqual([false]);
  });
});

describe('tab', () => {
  it('moves focus with Tab and with Shift+Tab, then returns the snapshot', async () => {
    const container = render(
      `${item('a', 'tabindex="0"')}<button id="next">next</button>`,
    );
    const user = userEvent.setup();
    container.querySelectorAll('button')[0].focus();
    await tab(user, container);
    expect(document.activeElement?.id).toBe('next');
    const back = await tab(user, container, true);
    expect(back.focusedId).toBe('a');
  });

  it('fails when the collection has no single tab stop afterwards', async () => {
    const container = render(item('a', 'tabindex="-1"'));
    await expect(tab(userEvent.setup(), container)).rejects.toThrow();
  });
});

describe('type', () => {
  it('sends every character as its own key and asserts after each', async () => {
    const container = render(`${item('a', 'tabindex="0"')}<input />`);
    const user = userEvent.setup();
    container.querySelector('input')?.focus();
    const keys: string[] = [];
    container.addEventListener('keydown', (event) => keys.push(event.key));
    await type(user, container, 'a b');
    expect(keys).toEqual(['a', ' ', 'b']);
    expect(container.querySelector('input')).toHaveValue('a b');
  });

  it('fails after the first key when the tab stop is lost', async () => {
    const container = render(`${item('a', 'tabindex="0"')}<input />`);
    const user = userEvent.setup();
    container.querySelector('input')?.focus();
    container.addEventListener('keydown', () => {
      container.querySelector('button')?.setAttribute('tabindex', '-1');
    });
    await expect(type(user, container, 'ab')).rejects.toThrow();
  });

  it('refuses empty text, which would assert nothing', async () => {
    const container = render(item('a', 'tabindex="0"'));
    await expect(type(userEvent.setup(), container, '')).rejects.toThrow(
      /nothing to type/,
    );
  });
});

describe('clickElement', () => {
  it('clicks the element, which need not be an item, then asserts the tab stop', async () => {
    const container = render(`${item('a', 'tabindex="0"')}<input />`);
    const input = container.querySelector('input') as HTMLInputElement;
    const snapshot = await clickElement(userEvent.setup(), container, input);
    expect(input).toHaveFocus();
    expect(snapshot.tabStopIds).toEqual(['a']);
  });

  it('fails when the collection has no single tab stop afterwards', async () => {
    const container = render(`${item('a', 'tabindex="-1"')}<input />`);
    const input = container.querySelector('input') as HTMLInputElement;
    await expect(clickElement(userEvent.setup(), container, input)).rejects.toThrow();
  });
});
