import { describe, expect, it } from 'vitest';
import { KeyboardKey } from '@keys/KeyboardKey';
import { chord, expectFocusAt, press, readCollection } from '../keyboardSession';
import { disableItems, renderMasonry } from '../fixtures';
import type { MasonryProps } from '../Masonry';
import { MASONRY_LABEL, TILE_BOXES, TILE_IDS, TILES } from './constants';

const [T1, T2, T3, T4, T5, T6, T7, T8] = TILE_IDS;
const { ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Home, End } = KeyboardKey;

function setup(props: Partial<MasonryProps> = {}) {
  return renderMasonry({
    label: MASONRY_LABEL,
    items: TILES,
    boxes: TILE_BOXES,
    ...props,
  });
}

describe('spatial: moving by position', () => {
  it('Down and Up walk a column of uneven tiles, one tab stop after every key', async () => {
    const { list, enter, user } = setup();
    await enter();
    expectFocusAt(await press(user, list, chord(ArrowDown)), T5);
    expectFocusAt(await press(user, list, chord(ArrowDown)), T8);
    expectFocusAt(await press(user, list, chord(ArrowUp)), T5);
    expectFocusAt(await press(user, list, chord(ArrowUp)), T1);
  });

  it('walks the other two columns the same way', async () => {
    const { list, enter, user } = setup();
    await enter();
    await press(user, list, chord(ArrowRight));
    expectFocusAt(await press(user, list, chord(ArrowDown)), T6);
    expectFocusAt(await press(user, list, chord(ArrowUp)), T2);
    await press(user, list, chord(ArrowRight));
    expectFocusAt(await press(user, list, chord(ArrowDown)), T4);
    expectFocusAt(await press(user, list, chord(ArrowDown)), T7);
    expectFocusAt(await press(user, list, chord(ArrowUp)), T4);
  });

  it('Left and Right pick the tile in the same row band, not the next in document order', async () => {
    const { list, enter, user } = setup();
    await enter();
    // Document order would say tile-2 follows tile-1; position says tile-6 is right of tile-5.
    await press(user, list, chord(ArrowDown));
    expectFocusAt(await press(user, list, chord(ArrowRight)), T6);
    expectFocusAt(await press(user, list, chord(ArrowRight)), T7);
    expectFocusAt(await press(user, list, chord(ArrowLeft)), T6);
  });

  it('a short tile can reach a taller neighbour that its row band misses', async () => {
    const { list, enter, user } = setup();
    await enter();
    await press(user, list, chord(ArrowRight));
    await press(user, list, chord(ArrowRight));
    await press(user, list, chord(ArrowDown));
    expectFocusAt(await press(user, list, chord(ArrowLeft)), T2);
  });

  it('with nothing in its row that way, uses the nearest tile in that direction', async () => {
    const { list, enter, user } = setup();
    await enter();
    await press(user, list, chord(ArrowRight));
    await press(user, list, chord(ArrowDown));
    // Tile-6 sits lower than every tile in the column to its left, so its row band is empty.
    expectFocusAt(await press(user, list, chord(ArrowLeft)), T5);
  });

  it('an edge tile can reach a tile in the next column whose centre lies ahead', async () => {
    const { list, enter, user } = setup();
    await enter();
    // Nothing is above tile-1 in its own column, but tile-3 has a higher centre.
    expectFocusAt(await press(user, list, chord(ArrowUp)), T3);
  });

  it('stays put when no tile lies ahead and wrap is off', async () => {
    const { list, enter, user } = setup();
    await enter();
    expectFocusAt(await press(user, list, chord(ArrowLeft)), T1);
    await press(user, list, chord(End));
    expectFocusAt(await press(user, list, chord(ArrowDown)), T8);
    await press(user, list, chord(ArrowRight));
    expectFocusAt(await press(user, list, chord(ArrowRight)), T7);
  });

  it('with wrap, an arrow with nothing ahead jumps to the far edge of the same row or column', async () => {
    const { list, enter, user } = setup({ wrap: true });
    await enter();
    await press(user, list, chord(End));
    expectFocusAt(await press(user, list, chord(ArrowDown)), T1);
    await press(user, list, chord(End));
    await press(user, list, chord(ArrowRight));
    expectFocusAt(await press(user, list, chord(ArrowRight)), T8);
  });

  it('swaps Left and Right when the wall reads right to left', async () => {
    const { list, enter, user } = setup({ rtl: true });
    await enter();
    expectFocusAt(await press(user, list, chord(ArrowLeft)), T2);
    expectFocusAt(await press(user, list, chord(ArrowRight)), T1);
  });
});

describe('spatial: Home, End and disabled tiles', () => {
  it('Home and End go to the first and last tile in document order, wherever they sit', async () => {
    const { list, enter, user } = setup();
    await enter();
    await press(user, list, chord(ArrowRight));
    expectFocusAt(await press(user, list, chord(End)), T8);
    expectFocusAt(await press(user, list, chord(Home)), T1);
  });

  it('skips a disabled tile going down a column', async () => {
    const { list, enter, user } = setup({ items: disableItems(TILES, [T5]) });
    await enter();
    const snapshot = await press(user, list, chord(ArrowDown));
    expectFocusAt(snapshot, T8);
    expect(snapshot.tabStopIds).not.toContain(T5);
  });

  it('Home and End skip disabled tiles at the ends', async () => {
    const { list, enter, user } = setup({ items: disableItems(TILES, [T1, T8]) });
    expect(readCollection(list).tabStopIds).toEqual([T2]);
    await enter();
    expectFocusAt(await press(user, list, chord(End)), T7);
    expectFocusAt(await press(user, list, chord(Home)), T2);
  });
});

describe('spatial: before the tiles have a layout', () => {
  it('behaves as a vertical list in document order', async () => {
    const { list, enter, user } = setup({ boxes: {} });
    await enter();
    expectFocusAt(await press(user, list, chord(ArrowDown)), T2);
    expectFocusAt(await press(user, list, chord(ArrowDown)), T3);
    expectFocusAt(await press(user, list, chord(ArrowUp)), T2);
  });
});
