/** Splits a list into rows of `size`. The last row holds what is left, so it can be short. */
export function chunkRows<T>(list: T[], size: number): T[][] {
  const rows: T[][] = [];
  for (let start = 0; start < list.length; start += size) {
    rows.push(list.slice(start, start + size));
  }
  return rows;
}
