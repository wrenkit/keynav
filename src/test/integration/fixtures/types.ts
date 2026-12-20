import type { RenderResult } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';

/** What {@link renderListbox}, {@link renderGrid} and {@link renderMasonry} give a test. */
export interface RenderedCollection extends RenderResult {
  user: UserEvent;
  /** The collection element (listbox, grid or toolbar) the snapshot reads. */
  list: HTMLElement;
  /** The button before the collection in the tab order. */
  before: HTMLElement;
  /** Tabs from the button before into the collection, the way a keyboard user arrives, and asserts
   * the single tab stop. */
  enter: () => Promise<void>;
  /** The button after the collection in the tab order. */
  after: HTMLElement;
}

/** What {@link renderDialogList} gives a test. */
export interface RenderedDialog extends RenderResult {
  user: UserEvent;
  /** The button before the dialog opener in the tab order. */
  before: HTMLElement;
  /** The button after the dialog opener in the tab order. */
  after: HTMLElement;
  /** The button that opens the dialog. */
  opener: HTMLElement;
  /** The open dialog, or `null` while it is closed. */
  getDialog: () => HTMLElement | null;
  /** The listbox inside the open dialog. Throws while the dialog is closed. */
  getList: () => HTMLElement;
  /** The close button inside the open dialog. Throws while the dialog is closed. */
  getClose: () => HTMLElement;
}
