import { describe, expect, it } from 'vitest';
import { KeyboardKey } from '../KeyboardKey';
import { isActivationKey, isMenuKey, isRenameKey } from './actionKeys';

describe('isActivationKey', () => {
  it.each([
    ['Enter', { key: KeyboardKey.Enter, code: KeyboardKey.Enter }, true],
    // Both Enter keys report key "Enter"; only the numpad one has this code.
    ['numpad Enter', { key: 'Enter', code: KeyboardKey.NumpadEnter }, true],
    ['key alone', { key: KeyboardKey.Enter, code: '' }, true],
    ['code alone', { key: '', code: KeyboardKey.NumpadEnter }, true],
    ['Shift+Enter', { key: KeyboardKey.Enter, shiftKey: true }, true],
    ['Space', { key: ' ', code: KeyboardKey.Space }, false],
    ['Escape', { key: KeyboardKey.Escape, code: KeyboardKey.Escape }, false],
    ['Tab', { key: KeyboardKey.Tab, code: KeyboardKey.Tab }, false],
    ['a letter', { key: 'e', code: 'KeyE' }, false],
    ['key "Return"', { key: 'Return', code: 'Return' }, false],
    ['empty', { key: '', code: '' }, false],
  ])('for %s is %s', (_name, init, expected) => {
    expect(isActivationKey(new KeyboardEvent('keydown', init))).toBe(expected);
  });
});

describe('isRenameKey', () => {
  it.each([
    ['F2', { key: KeyboardKey.F2, code: KeyboardKey.F2 }, true],
    ['F2 by key alone', { key: KeyboardKey.F2 }, true],
    ['F2 by code alone', { code: KeyboardKey.F2 }, true],
    ['Shift+F2', { key: KeyboardKey.F2, shiftKey: true }, true],
    ['F1', { key: 'F1', code: 'F1' }, false],
    ['F3', { key: 'F3', code: 'F3' }, false],
    ['F12', { key: 'F12', code: 'F12' }, false],
    ['Enter', { key: KeyboardKey.Enter, code: KeyboardKey.Enter }, false],
    ['the letter f', { key: 'f', code: 'KeyF' }, false],
  ])('for %s is %s', (_name, init, expected) => {
    expect(isRenameKey(new KeyboardEvent('keydown', init))).toBe(expected);
  });
});

describe('isMenuKey', () => {
  it.each([
    [
      'ContextMenu',
      { key: KeyboardKey.ContextMenu, code: KeyboardKey.ContextMenu },
      true,
    ],
    ['ContextMenu by key alone', { key: KeyboardKey.ContextMenu }, true],
    ['ContextMenu by code alone', { code: KeyboardKey.ContextMenu }, true],
    ['ContextMenu with Shift', { key: KeyboardKey.ContextMenu, shiftKey: true }, true],
    [
      'Shift+F10',
      { key: KeyboardKey.F10, code: KeyboardKey.F10, shiftKey: true },
      true,
    ],
    ['Shift+F10 by key alone', { key: KeyboardKey.F10, shiftKey: true }, true],
    ['Shift+F10 by code alone', { code: KeyboardKey.F10, shiftKey: true }, true],
    ['F10 without Shift', { key: KeyboardKey.F10, code: KeyboardKey.F10 }, false],
    ['Shift+F9', { key: 'F9', code: 'F9', shiftKey: true }, false],
    ['Shift+F11', { key: 'F11', code: 'F11', shiftKey: true }, false],
    ['Shift alone', { key: 'Shift', code: 'ShiftLeft', shiftKey: true }, false],
    ['Alt+Shift+F10', { key: KeyboardKey.F10, shiftKey: true, altKey: true }, false],
    ['Ctrl+Shift+F10', { key: KeyboardKey.F10, shiftKey: true, ctrlKey: true }, false],
    ['Meta+Shift+F10', { key: KeyboardKey.F10, shiftKey: true, metaKey: true }, false],
    ['Ctrl+F10', { key: KeyboardKey.F10, code: KeyboardKey.F10, ctrlKey: true }, false],
    ['Enter', { key: KeyboardKey.Enter, code: KeyboardKey.Enter }, false],
    ['the letter m', { key: 'm', code: 'KeyM' }, false],
  ])('for %s is %s', (_name, init, expected) => {
    expect(isMenuKey(new KeyboardEvent('keydown', init))).toBe(expected);
  });

  it('accepts a plain object with the event fields, such as a React synthetic event', () => {
    const base = {
      key: 'F10',
      code: 'F10',
      ctrlKey: false,
      metaKey: false,
      altKey: false,
    };
    expect(isMenuKey({ ...base, shiftKey: true })).toBe(true);
    expect(isMenuKey({ ...base, shiftKey: false })).toBe(false);
  });
});
