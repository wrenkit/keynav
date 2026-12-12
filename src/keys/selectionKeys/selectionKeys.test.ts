import { afterEach, describe, expect, it, vi } from 'vitest';
import { isRangeModifier, isSelectAllKey, isToggleModifier } from './selectionKeys';

type Init = KeyboardEventInit & MouseEventInit;

function keydown(key: string, init: Init = {}) {
  return new KeyboardEvent('keydown', { key, ...init });
}

function click(init: Init = {}) {
  return new MouseEvent('click', init);
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('isToggleModifier', () => {
  it.each([
    ['macOS', true, { metaKey: true }, true],
    ['macOS', true, { ctrlKey: true }, false],
    ['macOS', true, { metaKey: true, ctrlKey: true }, true],
    ['macOS', true, { shiftKey: true }, false],
    ['macOS', true, { altKey: true }, false],
    ['macOS', true, {}, false],
    ['elsewhere', false, { ctrlKey: true }, true],
    ['elsewhere', false, { metaKey: true }, false],
    ['elsewhere', false, { ctrlKey: true, metaKey: true }, true],
    ['elsewhere', false, { shiftKey: true }, false],
    ['elsewhere', false, { altKey: true }, false],
    ['elsewhere', false, {}, false],
  ])('on %s (isMac %s) for %o is %s', (_platform, isMac, init, expected) => {
    expect(isToggleModifier(keydown('x', init), isMac)).toBe(expected);
    expect(isToggleModifier(click(init), isMac)).toBe(expected);
  });

  it('decides from the platform of the navigator when isMac is not passed', () => {
    vi.stubGlobal('navigator', { platform: 'MacIntel' });
    expect(isToggleModifier(click({ metaKey: true }))).toBe(true);
    expect(isToggleModifier(click({ ctrlKey: true }))).toBe(false);
    vi.stubGlobal('navigator', { platform: 'Win32' });
    expect(isToggleModifier(click({ metaKey: true }))).toBe(false);
    expect(isToggleModifier(click({ ctrlKey: true }))).toBe(true);
  });
});

describe('isRangeModifier', () => {
  it.each([
    [{ shiftKey: true }, true],
    [{ shiftKey: true, ctrlKey: true }, true],
    [{ ctrlKey: true }, false],
    [{ metaKey: true }, false],
    [{ altKey: true }, false],
    [{}, false],
  ])('for %o is %s', (init, expected) => {
    expect(isRangeModifier(keydown('ArrowDown', init))).toBe(expected);
    expect(isRangeModifier(click(init))).toBe(expected);
  });
});

describe('isSelectAllKey', () => {
  it.each([
    ['macOS', true, 'a', { metaKey: true }, true],
    ['macOS', true, 'A', { metaKey: true }, true],
    ['macOS', true, 'a', { ctrlKey: true }, false],
    ['macOS', true, 'a', {}, false],
    ['macOS', true, 'b', { metaKey: true }, false],
    ['macOS', true, 'a', { metaKey: true, shiftKey: true }, false],
    ['macOS', true, 'a', { metaKey: true, altKey: true }, false],
    ['elsewhere', false, 'a', { ctrlKey: true }, true],
    ['elsewhere', false, 'A', { ctrlKey: true }, true],
    ['elsewhere', false, 'a', { metaKey: true }, false],
    ['elsewhere', false, 'a', {}, false],
    ['elsewhere', false, 'z', { ctrlKey: true }, false],
    ['elsewhere', false, 'a', { ctrlKey: true, shiftKey: true }, false],
    ['elsewhere', false, 'a', { ctrlKey: true, altKey: true }, false],
    ['elsewhere', false, 'Control', { ctrlKey: true }, false],
    ['elsewhere', false, 'aa', { ctrlKey: true }, false],
    ['elsewhere', false, '', { ctrlKey: true }, false],
  ])('on %s (isMac %s) for key %j with %o is %s', (_p, isMac, key, init, expected) => {
    expect(isSelectAllKey(keydown(key, init), isMac)).toBe(expected);
  });

  it('decides from the platform of the navigator when isMac is not passed', () => {
    vi.stubGlobal('navigator', { platform: 'MacIntel' });
    expect(isSelectAllKey(keydown('a', { metaKey: true }))).toBe(true);
    expect(isSelectAllKey(keydown('a', { ctrlKey: true }))).toBe(false);
    vi.stubGlobal('navigator', { platform: 'Linux x86_64' });
    expect(isSelectAllKey(keydown('a', { ctrlKey: true }))).toBe(true);
  });
});
