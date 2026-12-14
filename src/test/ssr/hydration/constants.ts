import { KeyboardKey } from '@keys/KeyboardKey';
import type { FixtureBoxes } from '@test/fixtureBoxes';
import { FRUIT_IDS } from '@test/integration/fixtures/constants';
import { SERVER_CASES } from '../serverRender/constants';
import type { ServerCase } from '../serverRender/constants';

/** The cases that are rendered, hydrated and driven with the keyboard. */
export const HYDRATION_CASES: ServerCase[] = SERVER_CASES.filter(({ name }) =>
  [
    'a vertical list',
    'a horizontal list that reads right to left',
    'a grid with fixed columns',
    'a default focused item',
    'a controlled focused item',
    'multiple selection with a default selection',
    'a disabled item',
  ].includes(name),
);

/** The case whose columns are measured after the first commit. */
export const MEASURED_GRID_NAME = 'a grid whose columns are measured later';

/** The case with the spatial layout. */
export const SPATIAL_NAME = 'the spatial layout';

/** Two columns of three tiles, so Right goes across and not to the next item in the markup. */
export const SPATIAL_BOXES: FixtureBoxes = {
  [FRUIT_IDS[0]]: { left: 0, top: 0, width: 100, height: 50 },
  [FRUIT_IDS[1]]: { left: 0, top: 60, width: 100, height: 50 },
  [FRUIT_IDS[2]]: { left: 0, top: 120, width: 100, height: 50 },
  [FRUIT_IDS[3]]: { left: 200, top: 0, width: 100, height: 50 },
  [FRUIT_IDS[4]]: { left: 200, top: 60, width: 100, height: 50 },
  [FRUIT_IDS[5]]: { left: 200, top: 120, width: 100, height: 50 },
};

/** Where Tab enters a hydrated collection, and where one key then goes. */
export interface KeyCase {
  /** The name of the server case this applies to. */
  name: string;
  /** The key to press after Tab. Left out when the case is controlled and no key can move focus. */
  key?: KeyboardKey;
  /** The id Tab enters on. */
  entersAt: string;
  /** The id focus is on after `key`. */
  expected: string;
}

const { ArrowDown, ArrowLeft, ArrowRight } = KeyboardKey;

export const KEY_CASES: KeyCase[] = [
  {
    name: 'a vertical list',
    key: ArrowDown,
    entersAt: FRUIT_IDS[0],
    expected: FRUIT_IDS[1],
  },
  // Right to left: ArrowLeft is "next".
  {
    name: 'a horizontal list that reads right to left',
    key: ArrowLeft,
    entersAt: FRUIT_IDS[0],
    expected: FRUIT_IDS[1],
  },
  {
    name: 'a grid with fixed columns',
    key: ArrowDown,
    entersAt: FRUIT_IDS[0],
    expected: FRUIT_IDS[3],
  },
  {
    name: 'a default focused item',
    key: ArrowDown,
    entersAt: FRUIT_IDS[2],
    expected: FRUIT_IDS[3],
  },
  // The parent owns focus here and the test never changes it, so a key cannot move it.
  { name: 'a controlled focused item', entersAt: FRUIT_IDS[3], expected: FRUIT_IDS[3] },
  {
    name: 'multiple selection with a default selection',
    key: ArrowDown,
    entersAt: FRUIT_IDS[0],
    expected: FRUIT_IDS[1],
  },
  // The second item is disabled, so Down skips it.
  {
    name: 'a disabled item',
    key: ArrowDown,
    entersAt: FRUIT_IDS[0],
    expected: FRUIT_IDS[2],
  },
];
