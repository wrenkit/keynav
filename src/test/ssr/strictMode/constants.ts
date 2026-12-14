import { KeynavLayout, KeynavSelection } from '@react';
import { FRUIT_IDS } from '@test/integration/fixtures/constants';
import type { ListboxProps } from '@test/integration/Listbox';
import { BASE_LISTBOX } from '../serverRender/constants';

/** A collection a Strict Mode test mounts, with the id one ArrowDown from the first Tab stop. */
export interface StrictCase {
  name: string;
  props: ListboxProps;
  /** Where Tab enters. */
  entersAt: string;
  /** Where ArrowDown goes from there. */
  afterDown: string;
}

const [FIRST, SECOND, THIRD, FOURTH] = FRUIT_IDS;

export const STRICT_CASES: StrictCase[] = [
  { name: 'a vertical list', props: BASE_LISTBOX, entersAt: FIRST, afterDown: SECOND },
  {
    name: 'a grid with fixed columns',
    props: { ...BASE_LISTBOX, layout: KeynavLayout.Grid, columns: 3 },
    entersAt: FIRST,
    afterDown: FOURTH,
  },
  {
    name: 'a default focused item',
    props: { ...BASE_LISTBOX, defaultFocusedId: THIRD },
    entersAt: THIRD,
    afterDown: FOURTH,
  },
  {
    name: 'multiple selection',
    props: { ...BASE_LISTBOX, selection: KeynavSelection.Multiple },
    entersAt: FIRST,
    afterDown: SECOND,
  },
];
