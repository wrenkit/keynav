/** The text of the dialog the Focus trap story opens. */
export interface FocusTrapDialogContent {
  /** The dialog's accessible name, shown as its heading. */
  title: string;
  /** The dialog's accessible description: what the keys do inside it. */
  description: string;
  /** The label of the button that closes the dialog, and the first tabbable element in it. */
  closeLabel: string;
  /** The accessible name of the text field, the element that gets the initial focus. */
  fieldLabel: string;
  /** The label of the button that closes the dialog after the field is filled in. */
  saveLabel: string;
}

/** The text for the Controls panel, one entry per control. */
export interface FocusTrapControls {
  initialFocus: string;
  returnFocus: string;
}

/** Everything the demo itself renders. These fields are the demo component's props. */
export interface FocusTrapDemoContent {
  /** The label of the button that opens the dialog. */
  openLabel: string;
  /** The dialog's text. */
  dialog: FocusTrapDialogContent;
}

/** The whole Focus trap content file: the demo content plus the Controls panel text. */
export interface FocusTrapContent extends FocusTrapDemoContent {
  /** Descriptions for the Controls panel. */
  controls: FocusTrapControls;
}
