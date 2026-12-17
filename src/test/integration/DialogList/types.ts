import type { ListboxProps } from '../Listbox';

export interface DialogListProps {
  /** The text of the button that opens the dialog. */
  openLabel: string;
  /** The accessible name of the dialog. */
  dialogLabel: string;
  /** The text of the button that closes the dialog. */
  closeLabel: string;
  /** The listbox inside the dialog, with its own options. */
  list: ListboxProps;
  /** Whether closing returns focus to the opener. Defaults to the hook's default, `true`. */
  returnFocus?: boolean;
  /** Whether Escape leaves the dialog open, as an app that ignores `onDismiss` would. */
  keepOpenOnDismiss?: boolean;
  /** Called each time Escape reaches the dialog, before it closes. */
  onDismiss?: () => void;
}
