import { BYTES_PER_KB, PERCENT, REPORT_LOCALE } from './constants';

const integers = new Intl.NumberFormat(REPORT_LOCALE, { maximumFractionDigits: 0 });
const oneDecimal = new Intl.NumberFormat(REPORT_LOCALE, {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/** Bytes as size-limit prints them: `447 B` under 1 kB, otherwise `3.79 kB`. */
export function formatBytes(bytes: number): string {
  return bytes < BYTES_PER_KB
    ? `${integers.format(bytes)} B`
    : `${(bytes / BYTES_PER_KB).toFixed(2)} kB`;
}

export function formatInteger(value: number): string {
  return integers.format(value);
}

/** A share of a budget, in percent with one decimal. */
export function formatPercent(part: number, whole: number): string {
  return `${oneDecimal.format(whole === 0 ? 0 : (part / whole) * PERCENT)}%`;
}

export function share(part: number, whole: number): number {
  return whole === 0 ? 0 : Math.min(PERCENT, (part / whole) * PERCENT);
}

/** Nanoseconds as `1.39 µs`, or `415 µs` and `1.20 ms` for larger values. */
export function formatDuration(ns: number): string {
  if (ns < BYTES_PER_KB) return `${integers.format(ns)} ns`;
  if (ns < BYTES_PER_KB * BYTES_PER_KB) {
    const us = ns / BYTES_PER_KB;
    return `${us < 10 ? oneDecimal.format(us) : integers.format(us)} µs`;
  }
  return `${(ns / (BYTES_PER_KB * BYTES_PER_KB)).toFixed(2)} ms`;
}

/** A report timestamp, in UTC, labelled as such. */
export function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  return `${date.toISOString().slice(0, 16).replace('T', ' ')} UTC`;
}

/**
 * A bar length for times that span orders of magnitude, on a log scale from 1 ns to the
 * largest value, so a fast operation still draws a visible bar.
 */
export function logShare(value: number, largest: number): number {
  if (value <= 1 || largest <= 1) return 0;
  return Math.min(PERCENT, (Math.log10(value) / Math.log10(largest)) * PERCENT);
}
