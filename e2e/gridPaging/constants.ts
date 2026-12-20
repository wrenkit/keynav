import { KeynavLayout } from '@core/enums';
import { KeyboardKey } from '@keys/KeyboardKey';
import { playgroundContent } from '../playground';
import type { StoryArgs } from '../storybook';
import type { PagingCase } from './types';

const { ArrowRight, PageDown, PageUp } = KeyboardKey;

/** The items the Playground renders, in document order. */
export const { items: ITEMS } = playgroundContent;

export const PLAYGROUND_STORY_ID = 'react-usekeynav--playground';

/** Two columns make six rows of the story's twelve items. */
export const COLUMNS = 2;

export const GRID_ARGS: StoryArgs = { layout: KeynavLayout.Grid, columns: COLUMNS };

export const GRID_SELECTOR = '[role=grid]';
export const CELL_SELECTOR = '[role=gridcell]';

/**
 * How much of a row shows below the last whole visible row. Page Down and Page Up count the
 * whole rows that fit in the grid's box, so the box is cut half a row past a whole number of
 * rows, which keeps the count clear of any rounding in the browser.
 */
export const PEEK_ROWS = 0.5;

/** The first item, the one Tab enters on. */
export const FIRST_ITEM = 0;

/**
 * Walks through the six rows, two columns. From a row, Page Down moves down by the visible
 * rows and stops on the last row, and Page Up moves up the same way and stops on the first.
 */
export const CASES: PagingCase[] = [
  {
    visibleRows: 2,
    start: [],
    steps: [
      { key: PageDown, expected: 4 },
      { key: PageDown, expected: 8 },
      { key: PageDown, expected: 10 },
      { key: PageUp, expected: 6 },
      { key: PageUp, expected: 2 },
      { key: PageUp, expected: 0 },
    ],
  },
  {
    visibleRows: 3,
    start: [{ key: ArrowRight, expected: 1 }],
    steps: [
      { key: PageDown, expected: 7 },
      { key: PageDown, expected: 11 },
      { key: PageUp, expected: 5 },
      { key: PageUp, expected: 1 },
    ],
  },
];
