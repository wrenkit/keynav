// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { watchBrowserGlobals } from '@test/watchBrowserGlobals';
import type { BrowserGlobalsWatch } from '@test/watchBrowserGlobals';
import { getSpatialTargetId } from '../layouts/spatial';
import { KeynavLayout } from '../enums';
import { createTypeahead } from '../typeahead';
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

let watch: BrowserGlobalsWatch | undefined;

afterEach(() => {
  watch?.stop();
  watch = undefined;
});

describe('createKeynav with the spatial layout on the server', () => {
  it('does not touch window, document or ResizeObserver', () => {
    watch = watchBrowserGlobals();

    const keynav = createKeynav({ ids: ['a', 'b', 'c'], layout: KeynavLayout.Spatial });
    keynav.setIds(['a', 'b']);
    keynav.setOptions({ layout: KeynavLayout.Grid });
    keynav.setOptions({ layout: KeynavLayout.Spatial });
    keynav.setOptions({ spatialHandler: getSpatialTargetId });
    keynav.setContainer(null);
    keynav.setFocusedId('b');
    expect(keynav.getTabIndex('b')).toBe(0);
    expect(keynav.getAriaIndices('a')).toBeNull();
    keynav.destroy();

    expect(watch.touched).toEqual([]);
  });
});

describe('createKeynav with typeahead on the server', () => {
  it('creates no timer and does not touch browser globals', () => {
    watch = watchBrowserGlobals();
    const setTimeoutSpy = vi.spyOn(globalThis, 'setTimeout');

    const keynav = createKeynav({
      ids: ['a', 'b'],
      typeaheadHandler: createTypeahead,
      typeahead: { timeoutMs: 100 },
      getItemText: (id) => id,
    });
    keynav.setOptions({ typeahead: true });
    keynav.setOptions({ typeahead: false });
    keynav.destroy();

    expect(setTimeoutSpy).not.toHaveBeenCalled();
    expect(watch.touched).toEqual([]);
    setTimeoutSpy.mockRestore();
  });
});
