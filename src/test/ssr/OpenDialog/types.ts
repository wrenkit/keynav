import type { UseFocusTrapOptions } from '@use-focus-trap';

export interface OpenDialogProps extends UseFocusTrapOptions {
  /** The text of the one button inside the dialog. */
  buttonLabel: string;
}
