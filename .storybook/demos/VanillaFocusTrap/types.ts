/** The text of the vanilla dialog trap demo. */
export interface VanillaTrapContent {
  openLabel: string;
  closeLabel: string;
  title: string;
  description: string;
  fieldLabel: string;
  saveLabel: string;
  stateReadout: { label: string; open: string; closed: string };
}

/** Storybook action handlers for the trap demo. */
export interface VanillaTrapActions {
  onOpen?: (dialog: string) => void;
  onClose?: (dialog: string) => void;
  onEscape?: (dialog: string) => void;
}

/** Options the demo passes to `createFocusTrap`. */
export interface VanillaTrapOptions {
  initialFocus?: boolean;
  returnFocus?: boolean;
}

/** Props of the vanilla dialog demo: its copy, the trap options and the action handlers. */
export type VanillaFocusTrapProps = VanillaTrapContent &
  VanillaTrapOptions & { actions?: VanillaTrapActions };
