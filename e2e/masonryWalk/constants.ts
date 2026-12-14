import { KeynavLayout } from '@core/enums';
import { KeyboardKey } from '@keys/KeyboardKey';
import { playgroundContent } from '../playground';
import type { StoryArgs } from '../storybook';
import type { WalkStep } from './types';

const { ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Home, End } = KeyboardKey;

/** The tiles the Masonry story renders, in document order. */
export const { tiles: TILES } = playgroundContent;

export const MASONRY_STORY_ID = 'react-usekeynav--masonry';

/** The Masonry story's own args, so the walk does not depend on the story file. */
export const MASONRY_ARGS: StoryArgs = { layout: KeynavLayout.Spatial };

/**
 * The tiles in each CSS column, as indices into {@link TILES}, top to bottom. This is how the
 * story's CSS columns lay out its twelve tiles at the desktop widths the projects use; the
 * first test checks it against the real boxes, so a layout change fails there first.
 */
export const COLUMN_INDICES: number[][] = [
  [0, 1, 2, 3],
  [4, 5, 6, 7],
  [8, 9, 10, 11],
];

/** The tile with focus after the first Tab. */
export const FIRST_TILE = 0;

/**
 * One walk through the wall, with the tile each key must reach. The middle of a column goes
 * straight up or down. The bottom of the first column has nothing below it, so Down takes
 * the nearest tile below its center (the top of the next column). Left and Right pick the
 * tile in the same row band, and stay put at an edge.
 */
export const WALK: WalkStep[] = [
  { key: ArrowDown, expected: 1 },
  { key: ArrowDown, expected: 2 },
  { key: ArrowDown, expected: 3 },
  { key: ArrowDown, expected: 7 },
  { key: ArrowRight, expected: 11 },
  { key: ArrowRight, expected: 11 },
  { key: ArrowUp, expected: 10 },
  { key: ArrowUp, expected: 9 },
  { key: ArrowLeft, expected: 5 },
  { key: ArrowLeft, expected: 1 },
  { key: ArrowLeft, expected: 1 },
  { key: Home, expected: 0 },
  { key: End, expected: 11 },
];

/** With `wrap` on. */
export const WRAP_ARGS: StoryArgs = { ...MASONRY_ARGS, wrap: true };

/**
 * With `wrap`, an arrow with no tile ahead of the current one's center jumps to the farthest
 * tile on the opposite edge of its row or column. Tiles are compared by center, so Up from the
 * first tile does not wrap: the short tile at the top of the last column has a higher center
 * and is picked as the nearest one above. Left from the first tile has nothing to its left,
 * and Weather, the tile with the highest center, has nothing above it.
 */
export const WRAP_WALK: WalkStep[] = [
  { key: ArrowLeft, expected: 8 },
  { key: ArrowUp, expected: 11 },
  { key: ArrowRight, expected: 3 },
  { key: ArrowDown, expected: 7 },
  { key: ArrowDown, expected: 4 },
];
