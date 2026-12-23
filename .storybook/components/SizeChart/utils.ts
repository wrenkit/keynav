const BYTES_PER_KB = 1000;
const PERCENT = 100;

/** Separates the scope from the entry name in an entry point, such as `@wrenkit/keynav/core`. */
const ENTRY_SEPARATOR = '/';

/** Formats bytes the way size-limit prints them: bytes below 1 kB, otherwise kB with two decimals. */
export function formatBytes(bytes: number): string {
  if (bytes < BYTES_PER_KB) return `${bytes} B`;
  return `${(bytes / BYTES_PER_KB).toFixed(2)} kB`;
}

/** The share of the budget a size uses, from 0 to 100, rounded to a whole number. */
export function budgetShare(size: number, limit: number): number {
  return Math.min(PERCENT, Math.round((size / limit) * PERCENT));
}

/**
 * The parts of an entry point name, split after each slash, so a narrow screen can break the name
 * there instead of in the middle of a word. Joined with slashes, the parts give the name back.
 */
export function splitEntryName(entry: string): string[] {
  const parts = entry.split(ENTRY_SEPARATOR);
  return parts.map((part, index) =>
    index < parts.length - 1 ? `${part}${ENTRY_SEPARATOR}` : part,
  );
}
