// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { createKeynav } from './createKeynav';

describe('createKeynav without a DOM', () => {
  it('creates and runs a controller when window and document do not exist', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');

    const keynav = createKeynav({ ids: ['a', 'b'] });
    keynav.setIds(['a', 'b', 'c']);
    keynav.setFocusedId('b');

    expect(keynav.focusedId).toBe('b');
    expect(keynav.getTabIndex('b')).toBe(0);
    expect(() => keynav.destroy()).not.toThrow();
  });
});
