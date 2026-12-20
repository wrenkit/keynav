import { describe, expect, it } from 'vitest';
import * as keys from './index';

describe('the keys entry', () => {
  it('exports KeyboardKey and the six predicates, and nothing else at runtime', () => {
    expect(Object.keys(keys).sort()).toEqual([
      'KeyboardKey',
      'isActivationKey',
      'isMenuKey',
      'isRangeModifier',
      'isRenameKey',
      'isSelectAllKey',
      'isToggleModifier',
    ]);
  });

  it('lets one handler tell the keys apart', () => {
    const press = (init: KeyboardEventInit) => new KeyboardEvent('keydown', init);
    expect(keys.isActivationKey(press({ key: 'Enter', code: 'NumpadEnter' }))).toBe(
      true,
    );
    expect(keys.isRenameKey(press({ key: 'F2' }))).toBe(true);
    expect(keys.isMenuKey(press({ key: 'F10', shiftKey: true }))).toBe(true);
    expect(keys.isRangeModifier(press({ shiftKey: true }))).toBe(true);
    expect(keys.isToggleModifier(press({ ctrlKey: true }), false)).toBe(true);
    expect(keys.isSelectAllKey(press({ key: 'a', metaKey: true }), true)).toBe(true);
  });
});
