import type { DocHeroAction } from '../../components/DocHero';
import type { EntryCard } from '../../components/EntryCardGrid';
import type { EntryMapItem } from '../../components/EntryMap';
import type { LayoutDiagram } from '../../components/LayoutDiagramGrid';
import type { SizeEntry } from '../../components/SizeChart';
import type { Stat } from '../../components/StatGrid';

/** Everything the guide pages draw with the documentation components. */
/** The banner of one guide page. */
export interface DocPageHeader {
  eyebrow: string;
  title: string;
  lead: string;
  compact: boolean;
  actions: DocHeroAction[];
}

export interface DocsContent {
  pages: Record<
    | 'gettingStarted'
    | 'api'
    | 'keyboard'
    | 'aria'
    | 'wcag'
    | 'ssr'
    | 'useKeynav'
    | 'useFocusTrap',
    DocPageHeader
  >;
  hero: {
    eyebrow: string;
    title: string;
    lead: string;
    actions: DocHeroAction[];
  };
  statsLabel: string;
  stats: Stat[];
  sectionsLabel: string;
  sections: EntryCard[];
  /** The section cards without Getting started, for its "Where to go next". */
  nextSteps: EntryCard[];
  layoutsLabel: string;
  layouts: LayoutDiagram[];
  mapLabel: string;
  mapKindLabels: Record<EntryMapItem['kind'], string>;
  map: EntryMapItem[];
  sizes: {
    caption: string;
    labels: { entry: string; usage: string; size: string; budget: string };
    note: string;
    entries: SizeEntry[];
  };
}
