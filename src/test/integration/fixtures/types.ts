import type { RenderResult } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';

/** What {@link renderListbox} gives a test. */
export interface RenderedListbox extends RenderResult {
  user: UserEvent;
  /** The `listbox` element, the container the collection snapshot reads. */
  list: HTMLElement;
  /** The button before the listbox in the tab order. */
  before: HTMLElement;
  /** Tabs from the button before into the listbox, the way a keyboard user arrives. */
  enter: () => Promise<void>;
  /** The button after the listbox in the tab order. */
  after: HTMLElement;
}
