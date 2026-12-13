import type { RenderResult } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';

/** What {@link renderListbox}, {@link renderGrid} and {@link renderMasonry} give a test. */
export interface RenderedCollection extends RenderResult {
  user: UserEvent;
  /** The collection element (listbox, grid or toolbar) the snapshot reads. */
  list: HTMLElement;
  /** The button before the collection in the tab order. */
  before: HTMLElement;
  /** Tabs from the button before into the collection, the way a keyboard user arrives. */
  enter: () => Promise<void>;
  /** The button after the collection in the tab order. */
  after: HTMLElement;
}
