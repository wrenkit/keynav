/** Items in the collection each benchmark runs on. */
export const ITEM_COUNT = 1000;

/** Columns of the grid benchmark. */
export const GRID_COLUMNS = 10;

/** Tiles per row of the spatial benchmark's uneven layout. */
export const SPATIAL_COLUMNS = 20;

/** Buttons inside the focus trap benchmark's container. */
export const TRAP_BUTTON_COUNT = 20;

/** Batches run before timing, so the JavaScript engine has optimized the code. */
export const WARMUP_BATCHES = 3;

/** Timed batches; the median of them is reported. */
export const BATCH_COUNT = 15;
