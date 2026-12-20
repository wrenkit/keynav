const BYTES_PER_KB = 1000;
const PERCENT = 100;

/** Formats bytes the way `npm run size` prints them: bytes below 1 kB, otherwise kB with two decimals. */
export function formatBytes(bytes: number): string {
  if (bytes < BYTES_PER_KB) return `${bytes} B`;
  return `${(bytes / BYTES_PER_KB).toFixed(2)} kB`;
}

/** The share of the budget a size uses, from 0 to 100, rounded to a whole number. */
export function budgetShare(size: number, limit: number): number {
  return Math.min(PERCENT, Math.round((size / limit) * PERCENT));
}
