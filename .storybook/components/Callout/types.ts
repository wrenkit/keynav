import type { ReactNode } from 'react';

export type CalloutTone = 'info' | 'tip' | 'warning';

export interface CalloutProps {
  tone?: CalloutTone;
  /** A short bold lead, such as "Tip" or "Decision". */
  title: string;
  children: ReactNode;
}
