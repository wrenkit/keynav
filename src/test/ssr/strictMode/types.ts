import type { RenderedCollection } from '@test/integration/fixtures';
import type { ListboxProps } from '@test/integration/Listbox';

/** A collection rendered in Strict Mode between two buttons. */
export interface StrictListbox extends Omit<RenderedCollection, 'rerender'> {
  /** Renders the same collection again with other props, still in Strict Mode. */
  update: (props: ListboxProps) => void;
}
