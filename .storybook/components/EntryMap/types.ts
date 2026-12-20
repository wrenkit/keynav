/** One package entry point in the export map. */
export interface EntryMapItem {
  entry: string;
  exports: string;
  use: string;
  /** `react` for the React entries, `plain` for the framework-agnostic ones. */
  kind: 'react' | 'plain';
}

export interface EntryMapProps {
  label: string;
  items: EntryMapItem[];
  kindLabels: Record<EntryMapItem['kind'], string>;
}
