import type { Page } from '@playwright/test';
import { TILES } from './constants';

/**
 * The tile indices in each visual column, top to bottom, read from the real boxes: tiles that
 * share a left edge (within a pixel) are one column.
 */
export async function readColumnIndices(page: Page): Promise<number[][]> {
  const boxes = await page.locator('[role=toolbar] > *').evaluateAll((tiles) =>
    tiles.map((tile) => {
      const { left, top } = tile.getBoundingClientRect();
      return { left: Math.round(left), top };
    }),
  );
  if (boxes.length !== TILES.length)
    throw new Error('The story did not render every tile.');
  const lefts = [...new Set(boxes.map(({ left }) => left))].sort((a, b) => a - b);
  return lefts.map((left) =>
    boxes
      .map((box, index) => ({ ...box, index }))
      .filter((box) => box.left === left)
      .sort((a, b) => a.top - b.top)
      .map(({ index }) => index),
  );
}
