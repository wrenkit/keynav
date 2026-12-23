import type { DocHeroProps } from '../../components/DocHero';
import type { PlaygroundItem, PlaygroundReadout, PlaygroundTile } from '../playground';

/** A vanilla keynav demo's collection. */
export interface CoreCollectionContent {
  label: string;
  items?: PlaygroundItem[];
  tiles?: PlaygroundTile[];
  columns?: number;
}

/** The vanilla dialog trap demo's text. */
export interface CoreTrapContent {
  openLabel: string;
  closeLabel: string;
  title: string;
  description: string;
  fieldLabel: string;
  saveLabel: string;
  stateReadout: { label: string; open: string; closed: string };
}

/** The content of the Core vanilla demos. */
export interface CoreDemosContent {
  badge: string;
  focusedReadout: PlaygroundReadout;
  selectedReadout: PlaygroundReadout;
  countReadout: PlaygroundReadout;
  typeaheadReadout: PlaygroundReadout;
  wrapToggle: { label: string; onLabel: string; offLabel: string };
  list: CoreCollectionContent & { items: PlaygroundItem[] };
  grid: CoreCollectionContent & { items: PlaygroundItem[]; columns: number };
  spatial: CoreCollectionContent & { tiles: PlaygroundTile[] };
  selection: CoreCollectionContent & { items: PlaygroundItem[] };
  trap: CoreTrapContent;
  controls: Record<'wrap' | 'columns' | 'initialFocus' | 'returnFocus', string>;
  /** The hero of each Core docs page. */
  docs: Record<'createKeynav' | 'createFocusTrap', DocHeroProps>;
}
