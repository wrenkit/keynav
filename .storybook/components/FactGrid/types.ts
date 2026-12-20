import type { ReactNode } from 'react';

/** The tone of a fact's label, for example "Yours" as a warning or "Library" as success. */
export type FactTone = 'neutral' | 'success' | 'warning' | 'info';

export interface FactGridProps {
  /** The accessible name of the list. */
  label: string;
  children: ReactNode;
}

export interface FactProps {
  /** The short bold lead of the fact, such as "Server render". */
  title: string;
  /** A small pill next to the title, such as an owner or a status. */
  badge?: string;
  tone?: FactTone;
  children: ReactNode;
}
