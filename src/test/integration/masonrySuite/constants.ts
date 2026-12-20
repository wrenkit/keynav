import type { FixtureBoxes } from '@test/fixtureBoxes';
import type { ListboxItem } from '../Listbox';

/** The accessible name of the wall. */
export const MASONRY_LABEL = 'Gallery';

/** The width of a column of tiles, and the gap between columns, in pixels. */
export const COLUMN_WIDTH = 100;
export const COLUMN_GAP = 10;

/**
 * Eight tiles of different heights in three columns, placed the way a masonry layout does: each
 * tile goes under the shortest column. Document order is placement order.
 *
 *     column 0   column 1   column 2
 *     tile-1     tile-2     tile-3
 *     tile-5     (tall)     tile-4
 *     tile-8     tile-6     tile-7
 */
export const TILES: ListboxItem[] = [1, 2, 3, 4, 5, 6, 7, 8].map((number) => ({
  id: `tile-${number}`,
  label: `Tile ${number}`,
}));

/** The ids of {@link TILES}, in document order. */
export const TILE_IDS: string[] = TILES.map(({ id }) => id);

/** The column and the vertical extent of each tile, in the order of {@link TILES}. */
const PLACEMENTS: { column: number; top: number; height: number }[] = [
  { column: 0, top: 0, height: 80 },
  { column: 1, top: 0, height: 150 },
  { column: 2, top: 0, height: 60 },
  { column: 2, top: 70, height: 100 },
  { column: 0, top: 90, height: 120 },
  { column: 1, top: 160, height: 70 },
  { column: 2, top: 180, height: 90 },
  { column: 0, top: 220, height: 60 },
];

/** The box of every tile, keyed by id. */
export const TILE_BOXES: FixtureBoxes = Object.fromEntries(
  PLACEMENTS.map(({ column, top, height }, index) => [
    TILE_IDS[index],
    { left: column * (COLUMN_WIDTH + COLUMN_GAP), top, width: COLUMN_WIDTH, height },
  ]),
);
