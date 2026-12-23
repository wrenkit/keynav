import type { ReactNode } from 'react';

export type StatusTone = 'neutral' | 'success' | 'warning' | 'info';

export interface StatusBadgeProps {
  tone?: StatusTone;
  children: ReactNode;
}
