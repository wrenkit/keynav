// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { createKeynav } from '../createKeynav';
import { isEditableTarget } from './utils';
import { isEditingKey } from './editing';

/** A key press as a host without a DOM builds it: a plain object with a `key` and a `target`. */
function keydown(key: string, target: unknown = null) {
  return { key, code: key, target } as KeyboardEvent;
}

describe('pausing while editing without a DOM', () => {
  it('has no Element global in this environment', () => {
    expect(typeof Element).toBe('undefined');
  });

  it('treats every target as not editable instead of throwing', () => {
    expect(isEditableTarget(null)).toBe(false);
    expect(isEditableTarget({} as EventTarget)).toBe(false);
    expect(isEditingKey(keydown('a'))).toBe(false);
    expect(isEditingKey(keydown('a', {}))).toBe(false);
  });

  it('lets a controller handle keys, including with a target', () => {
    const onActivate = (id: string) => ids.push(id);
    const ids: string[] = [];
    const keynav = createKeynav({ ids: ['a', 'b'], onActivate });
    expect(keynav.handleKeyDown(keydown('ArrowDown'))).toBe(true);
    expect(keynav.handleKeyDown(keydown('Enter', {}))).toBe(true);
    expect(ids).toEqual(['b']);
  });
});
