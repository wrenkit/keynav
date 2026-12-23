import type { CreateKeynavOptions } from '@core/createKeynav';
import type { CollectionSetup } from './mountCollection';
import type { KeynavLayout, KeynavSelection, SelectionModel } from '@core/enums';

/** One demo item: a stable id for the controller and the label people see. */
export interface VanillaItem {
  id: string;
  label: string;
}

/** A masonry tile: an item with the height it renders at, in pixels. */
export interface VanillaTile extends VanillaItem {
  height: number;
}

/** A readout under the demo: the text that names the value, and the text shown while it is empty. */
export interface VanillaReadout {
  label: string;
  empty: string;
}

/** A button of the demo's own toolbar, such as a direction or wrap toggle. */
export interface VanillaToggle {
  label: string;
  onLabel: string;
  offLabel: string;
}

/** The Storybook action handlers a demo calls, so the Actions panel logs what happened. */
export interface VanillaActions {
  onFocusedIdChange?: (id: string | null) => void;
  onSelectedIdsChange?: (ids: readonly string[]) => void;
  onActivate?: (id: string) => void;
}

/** What every vanilla keynav demo renders, whatever its layout. */
export interface VanillaKeynavContent {
  /** Accessible name of the collection. */
  label: string;
  items: VanillaItem[];
  focusedReadout: VanillaReadout;
}

/** Options of the vanilla list demo. */
export interface VanillaListOptions {
  wrap?: boolean;
  wrapToggle?: VanillaToggle;
}

/** Options of the vanilla grid demo. */
export interface VanillaGridOptions {
  columns: number;
  wrap?: boolean;
  wrapToggle?: VanillaToggle;
}

/** Options of the vanilla spatial demo. */
export interface VanillaSpatialOptions {
  tiles: VanillaTile[];
  wrap?: boolean;
}

/** Options of the vanilla selection and typeahead demo. */
export interface VanillaSelectionOptions {
  selection: KeynavSelection;
  selectionModel?: SelectionModel;
  selectedReadout: VanillaReadout;
  countReadout: VanillaReadout;
  typeaheadReadout: VanillaReadout;
  selectionLabel: string;
  selectionNames: Record<KeynavSelection, string>;
}

/** The core options a demo passes to `createKeynav`, built from its own options. */
export type VanillaCoreOptions = CreateKeynavOptions;

/** The layout a vanilla demo uses. */
export type VanillaLayout = KeynavLayout;

/** Props of a vanilla demo host: what to build, and the action handlers to call. */
export type VanillaKeynavProps = Omit<CollectionSetup, 'actions'> & {
  actions?: VanillaActions;
  /** Remounts the demo when a control it cannot update in place changes. */
  revision?: string | number | boolean;
};
