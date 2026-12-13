import focusTrap from './focusTrap.json';
import type { FocusTrapContent } from './types';

/** The typed Focus trap content. The compiler checks the JSON against {@link FocusTrapContent}. */
export const focusTrapContent: FocusTrapContent = focusTrap;

export type {
  FocusTrapContent,
  FocusTrapControls,
  FocusTrapDemoContent,
  FocusTrapDialogContent,
} from './types';
