import { KeynavLayout, KeynavSelection } from '../enums';
import { DEFAULT_TYPEAHEAD_TIMEOUT_MS } from '../typeahead/constants';
import type { KeynavDefaults, KeynavTabIndex } from './types';

/** The values used for options the caller leaves out. */
export const KEYNAV_DEFAULTS: KeynavDefaults = {
  layout: KeynavLayout.Vertical,
  wrap: false,
  selection: KeynavSelection.None,
  typeahead: { enabled: true, timeoutMs: DEFAULT_TYPEAHEAD_TIMEOUT_MS },
};

/** Tab index of the one item in the tab order. */
export const ACTIVE_TAB_INDEX: KeynavTabIndex = 0;

/** Tab index of every other item. */
export const INACTIVE_TAB_INDEX: KeynavTabIndex = -1;
