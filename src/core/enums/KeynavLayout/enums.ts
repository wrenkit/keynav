/**
 * How focusable items are arranged, which decides what the arrow keys do.
 */
export enum KeynavLayout {
  /** One column; ArrowUp and ArrowDown move focus. */
  Vertical = 'vertical',
  /** One row; ArrowLeft and ArrowRight move focus. */
  Horizontal = 'horizontal',
  /** A regular grid with a fixed number of columns. */
  Grid = 'grid',
  /** Items of uneven size (for example masonry); the nearest item in the pressed direction wins. */
  Spatial = 'spatial',
}
