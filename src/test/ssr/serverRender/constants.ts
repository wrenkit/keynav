import { KeynavLayout, KeynavSelection } from '@react';
import type { ListboxProps } from '@test/integration/Listbox';
import {
  FRUIT_IDS,
  FRUIT_ITEMS,
  LISTBOX_LABEL,
} from '@test/integration/fixtures/constants';
import { getSpatialTargetId } from '@spatial';

/** The options every server case starts from. */
export const BASE_LISTBOX: ListboxProps = { label: LISTBOX_LABEL, items: FRUIT_ITEMS };

/** One way to configure the collection, rendered on the server. */
export interface ServerCase {
  name: string;
  props: Partial<ListboxProps>;
}

/** Every layout and every option that changes what the hook renders. */
export const SERVER_CASES: ServerCase[] = [
  { name: 'a vertical list', props: {} },
  {
    name: 'a horizontal list that reads right to left',
    props: { layout: KeynavLayout.Horizontal, rtl: true },
  },
  {
    name: 'a grid with fixed columns',
    props: { layout: KeynavLayout.Grid, columns: 3 },
  },
  {
    name: 'a grid whose columns are measured later',
    props: { layout: KeynavLayout.Grid },
  },
  {
    name: 'the spatial layout',
    props: { layout: KeynavLayout.Spatial, spatialHandler: getSpatialTargetId },
  },
  { name: 'a default focused item', props: { defaultFocusedId: FRUIT_IDS[2] } },
  {
    name: 'a controlled focused item',
    props: { focusedId: FRUIT_IDS[3], onFocusedIdChange: () => undefined },
  },
  {
    name: 'multiple selection with a default selection',
    props: {
      selection: KeynavSelection.Multiple,
      defaultSelectedIds: [FRUIT_IDS[1], FRUIT_IDS[4]],
    },
  },
  { name: 'typeahead turned off', props: { typeahead: false } },
  {
    name: 'a disabled item',
    props: {
      items: FRUIT_ITEMS.map((item, index) => ({ ...item, disabled: index === 1 })),
    },
  },
];

/** The text of the button inside the server-rendered dialog. */
export const DIALOG_BUTTON_LABEL = 'Save';
