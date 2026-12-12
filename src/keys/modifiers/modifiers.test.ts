import { describe, expect, it } from 'vitest';
import { hasCommandModifier } from './modifiers';

describe('hasCommandModifier', () => {
  it.each([
    [{ ctrlKey: true }, true],
    [{ metaKey: true }, true],
    [{ altKey: true }, true],
    [{ ctrlKey: true, shiftKey: true }, true],
    [{ metaKey: true, altKey: true }, true],
    [{ shiftKey: true }, false],
    [{}, false],
  ])('for %o is %s', (init, expected) => {
    expect(hasCommandModifier(new KeyboardEvent('keydown', init))).toBe(expected);
  });

  it('reads a mouse event too', () => {
    expect(hasCommandModifier(new MouseEvent('click', { ctrlKey: true }))).toBe(true);
    expect(hasCommandModifier(new MouseEvent('click', { shiftKey: true }))).toBe(false);
  });
});
