import { afterEach, describe, expect, it } from 'vitest';
import { KeyboardKey } from '@keys/KeyboardKey';
import { isEditingKey } from './editing';

/** A key press dispatched on `target`; the event keeps its `target` after it was dispatched. */
function keydownOn(
  target: HTMLElement,
  key: string,
  init: KeyboardEventInit = {},
): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, ...init });
  target.dispatchEvent(event);
  return event;
}

function mount<T extends HTMLElement>(element: T): T {
  document.body.append(element);
  return element;
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('isEditingKey', () => {
  it.each([
    KeyboardKey.ArrowDown,
    KeyboardKey.Home,
    KeyboardKey.Enter,
    KeyboardKey.F2,
    KeyboardKey.Tab,
    'a',
    ' ',
  ])('is true for %j in a text input', (key) => {
    expect(isEditingKey(keydownOn(mount(document.createElement('input')), key))).toBe(
      true,
    );
  });

  it('is true in a textarea, a select and a contenteditable element', () => {
    const editable = document.createElement('div');
    editable.setAttribute('contenteditable', 'true');
    for (const element of [
      document.createElement('textarea'),
      document.createElement('select'),
      editable,
    ]) {
      expect(isEditingKey(keydownOn(mount(element), 'a'))).toBe(true);
    }
  });

  it('is false for Escape, which is left to the app', () => {
    const input = mount(document.createElement('input'));
    expect(isEditingKey(keydownOn(input, KeyboardKey.Escape))).toBe(false);
  });

  it('is false for a checkbox, a button and a plain item', () => {
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    for (const element of [
      checkbox,
      document.createElement('button'),
      document.createElement('li'),
    ]) {
      expect(isEditingKey(keydownOn(mount(element), KeyboardKey.ArrowDown))).toBe(
        false,
      );
    }
  });

  it('is false for an event that has no target', () => {
    expect(isEditingKey(new KeyboardEvent('keydown', { key: 'a' }))).toBe(false);
  });
});
