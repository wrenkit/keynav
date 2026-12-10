// @vitest-environment node
import { afterEach, describe, expect, it } from 'vitest';
import { watchBrowserGlobals } from '@test/watchBrowserGlobals';
import type { BrowserGlobalsWatch } from '@test/watchBrowserGlobals';
import { createMeasure } from './measure';

let watcher: BrowserGlobalsWatch | undefined;

afterEach(() => {
  watcher?.stop();
  watcher = undefined;
});

describe('createMeasure without a DOM', () => {
  it('has none of the browser globals in this environment', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
    expect(typeof ResizeObserver).toBe('undefined');
  });

  it('is created and used without touching window, document or ResizeObserver', () => {
    watcher = watchBrowserGlobals();
    const measure = createMeasure({
      getElement: () => undefined,
      getIds: () => ['a', 'b'],
      needsGeometry: () => true,
    });

    measure.sync();
    measure.startFrame();
    measure.invalidate();
    measure.setContainer(null);
    expect(measure.getElement('a')).toBeUndefined();
    expect(measure.getContainer()).toBeNull();
    expect(measure.hasGeometry()).toBe(false);
    expect(measure.isObserving).toBe(false);
    measure.destroy();

    expect(watcher.touched).toEqual([]);
  });
});
