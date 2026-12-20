import type { Page } from '@playwright/test';
import { CELL_SELECTOR, COLUMNS, GRID_SELECTOR, PEEK_ROWS } from './constants';

/**
 * Cuts the grid's box to `visibleRows` whole rows plus {@link PEEK_ROWS}, and lets it scroll,
 * the way an app puts a long grid in a scroll area. The row height is measured from the
 * rendered cells: the distance between the tops of the first two rows.
 */
export async function clipGridToRows(page: Page, visibleRows: number): Promise<void> {
  const tops = await page
    .locator(CELL_SELECTOR)
    .evaluateAll(
      (cells, columns) =>
        [cells[0], cells[columns]].map((cell) => cell.getBoundingClientRect().top),
      COLUMNS,
    );
  const pitch = tops[1] - tops[0];
  await page.locator(GRID_SELECTOR).evaluate(
    (grid, height) => {
      grid.style.maxHeight = `${height}px`;
      grid.style.overflow = 'auto';
      // Firefox makes a scrollable box a tab stop of its own. The grid already has its tab
      // stop on a cell, so the box is taken out of the Tab order.
      grid.tabIndex = -1;
    },
    (visibleRows + PEEK_ROWS) * pitch,
  );
}
