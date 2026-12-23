import { action } from 'storybook/actions';

/** The Storybook action handlers the playgrounds log to the Actions panel. */
export interface KeynavEvents {
  onFocusedIdChange?: (id: string | null) => void;
  onSelectedIdsChange?: (ids: readonly string[]) => void;
  onActivate?: (id: string) => void;
  onRename?: (id: string) => void;
  onMenu?: (id: string) => void;
}

/** Event args every keynav playground passes, logged in the Actions panel. */
export const KEYNAV_EVENT_ARGS: KeynavEvents = {
  onFocusedIdChange: action('onFocusedIdChange'),
  onSelectedIdsChange: action('onSelectedIdsChange'),
  onActivate: action('onActivate'),
  onRename: action('onRename'),
  onMenu: action('onMenu'),
};

const HIDDEN = { table: { disable: true } };

/** Controls metadata that hides every event arg and files it under Events. */
export const KEYNAV_EVENT_ARG_TYPES = {
  onFocusedIdChange: HIDDEN,
  onSelectedIdsChange: HIDDEN,
  onActivate: HIDDEN,
  onRename: HIDDEN,
  onMenu: HIDDEN,
};
