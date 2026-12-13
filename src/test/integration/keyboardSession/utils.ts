import type { UserEvent } from '@testing-library/user-event';
import { expect } from 'vitest';
import {
  EXPECTED_TAB_STOP_COUNT,
  ITEM_ID_ATTRIBUTE,
  ITEM_SELECTOR,
  SELECTED_ARIA_VALUE,
  TAB_STOP_TAB_INDEX,
} from './constants';
import type { KeyModifier } from './enums';
import type { CollectionSnapshot } from './types';

/** The ids of the items under a container, in document order, with their elements. */
function getItems(container: HTMLElement): { id: string; element: HTMLElement }[] {
  return Array.from(container.querySelectorAll<HTMLElement>(ITEM_SELECTOR)).map(
    (element) => ({ id: element.getAttribute(ITEM_ID_ATTRIBUTE) ?? '', element }),
  );
}

/**
 * Reads the collection under a container: which item has DOM focus, which are in the tab order
 * and which are selected. Reads the DOM only, so it sees what a user and a screen reader see.
 */
export function readCollection(container: HTMLElement): CollectionSnapshot {
  const items = getItems(container);
  const active = container.ownerDocument.activeElement;
  const focused = items.find(({ element }) => element === active);
  return {
    ids: items.map(({ id }) => id),
    focusedId: focused?.id ?? null,
    tabStopIds: items
      .filter(({ element }) => element.tabIndex === TAB_STOP_TAB_INDEX)
      .map(({ id }) => id),
    selectedIds: items
      .filter(
        ({ element }) => element.getAttribute('aria-selected') === SELECTED_ARIA_VALUE,
      )
      .map(({ id }) => id),
    selectableIds: items
      .filter(({ element }) => element.hasAttribute('aria-selected'))
      .map(({ id }) => id),
  };
}

/**
 * Asserts that exactly one item is in the tab order, so Tab enters and leaves the collection in
 * one stop, and returns the snapshot it read.
 */
export function expectSingleTabStop(container: HTMLElement): CollectionSnapshot {
  const snapshot = readCollection(container);
  expect(snapshot.tabStopIds).toHaveLength(EXPECTED_TAB_STOP_COUNT);
  return snapshot;
}

/**
 * Sends keys the way a user types them (user-event syntax, such as `{ArrowDown}` or
 * `{Shift>}{ArrowDown}{/Shift}`), then asserts the single tab stop and returns the snapshot.
 * Send one key per call, so the tab stop is checked after every key.
 */
export async function press(
  user: UserEvent,
  container: HTMLElement,
  keys: string,
): Promise<CollectionSnapshot> {
  await user.keyboard(keys);
  return expectSingleTabStop(container);
}

/**
 * Clicks the item with this id, then asserts the single tab stop and returns the snapshot.
 * Throws when the container has no such item.
 */
export async function click(
  user: UserEvent,
  container: HTMLElement,
  id: string,
): Promise<CollectionSnapshot> {
  const item = getItems(container).find((candidate) => candidate.id === id);
  if (!item) throw new Error(`No item with id "${id}" in the collection`);
  await user.click(item.element);
  return expectSingleTabStop(container);
}

/**
 * The user-event text for one key pressed while modifiers are held, for example
 * `chord('ArrowDown', Shift)` is `{Shift>}{ArrowDown}{/Shift}`. Pass `key` as user-event names
 * it: a `KeyboardKey` value, or a character such as `a` or a space.
 */
export function chord(key: string, ...modifiers: KeyModifier[]): string {
  const down = modifiers.map((modifier) => `{${modifier}>}`).join('');
  const up = [...modifiers]
    .reverse()
    .map((modifier) => `{/${modifier}}`)
    .join('');
  const pressed = key.length === 1 ? key : `{${key}}`;
  return `${down}${pressed}${up}`;
}

/** Asserts that DOM focus and the one tab stop are both on this item. */
export function expectFocusAt(snapshot: CollectionSnapshot, id: string): void {
  expect(snapshot.focusedId).toBe(id);
  expect(snapshot.tabStopIds).toEqual([id]);
}

/**
 * Asserts that every item carries `aria-selected`, and that exactly these ids are the selected
 * ones, in document order.
 */
export function expectSelection(
  snapshot: CollectionSnapshot,
  selectedIds: string[],
): void {
  expect(snapshot.selectableIds).toEqual(snapshot.ids);
  expect(snapshot.selectedIds).toEqual(selectedIds);
}

/**
 * Clicks the item with this id while holding modifiers, the way a Ctrl click or a Shift click is
 * made, releases them, then asserts the single tab stop and returns the snapshot.
 */
export async function clickWith(
  user: UserEvent,
  container: HTMLElement,
  id: string,
  ...modifiers: KeyModifier[]
): Promise<CollectionSnapshot> {
  const held = modifiers.map((modifier) => `{${modifier}>}`).join('');
  const released = [...modifiers]
    .reverse()
    .map((modifier) => `{/${modifier}}`)
    .join('');
  await user.keyboard(held);
  try {
    return await click(user, container, id);
  } finally {
    await user.keyboard(released);
  }
}

/**
 * Presses Tab, or Shift+Tab with `shift`, then asserts the single tab stop of the collection and
 * returns the snapshot. Use it for Tab inside a trap, where the collection is still on the page.
 */
export async function tab(
  user: UserEvent,
  container: HTMLElement,
  shift = false,
): Promise<CollectionSnapshot> {
  await user.tab({ shift });
  return expectSingleTabStop(container);
}

/**
 * Types text one character at a time, asserting the single tab stop after every key, and
 * returns the last snapshot. Throws for empty text, which would assert nothing.
 */
export async function type(
  user: UserEvent,
  container: HTMLElement,
  text: string,
): Promise<CollectionSnapshot> {
  const characters = [...text];
  if (characters.length === 0) throw new Error('There is nothing to type');
  let snapshot = readCollection(container);
  for (const character of characters) {
    snapshot = await press(user, container, character);
  }
  return snapshot;
}

/**
 * Clicks any element, for example a field inside an item, then asserts the single tab stop of
 * the collection and returns the snapshot.
 */
export async function clickElement(
  user: UserEvent,
  container: HTMLElement,
  element: HTMLElement,
): Promise<CollectionSnapshot> {
  await user.click(element);
  return expectSingleTabStop(container);
}
