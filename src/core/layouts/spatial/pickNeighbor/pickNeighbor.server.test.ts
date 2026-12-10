// @vitest-environment node
import { afterEach, describe, expect, it } from 'vitest';
import { Direction } from '@core/enums';
import { watchBrowserGlobals } from '@test/watchBrowserGlobals';
import type { BrowserGlobalsWatch } from '@test/watchBrowserGlobals';
import { EVEN_GRID } from './pickNeighbor.fixtures';
import { pickNeighbor } from './pickNeighbor';

let watch: BrowserGlobalsWatch | undefined;

afterEach(() => {
  watch?.stop();
  watch = undefined;
});

describe('pickNeighbor without a DOM', () => {
  it('picks a neighbor without touching window, document or ResizeObserver', () => {
    watch = watchBrowserGlobals();

    const picked = pickNeighbor({
      current: EVEN_GRID.boxes['5'],
      candidates: EVEN_GRID.ids
        .filter((id) => id !== '5')
        .map((id) => ({ id, box: EVEN_GRID.boxes[id] })),
      direction: Direction.Right,
      rtl: true,
      rowTolerance: 10,
    });

    expect(picked).toBe('4');
    expect(watch.touched).toEqual([]);
  });
});
