/** One fact card: a short value and what it measures. */
export interface Stat {
  value: string;
  label: string;
  detail?: string;
}

export interface StatGridProps {
  /** Names the list for assistive technology. */
  label: string;
  stats: Stat[];
}
