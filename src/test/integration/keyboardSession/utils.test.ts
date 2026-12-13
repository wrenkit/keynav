import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { KeyboardKey } from '@keys/KeyboardKey';
import { ITEM_ID_ATTRIBUTE } from './constants';
import { click, expectSingleTabStop, press, readCollection } from './utils';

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
