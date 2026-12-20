import type { KeyLegendGroup, KeyLegendLabels } from '@content/keyLegend';

/** What the legend reads from a story: its title and the args the Controls panel sets. */
export interface LegendStory {
  title: string;
  args: Record<string, unknown>;
}

/** The legend's props: the labels, and the groups to show. */
export interface KeyLegendProps extends KeyLegendLabels {
  groups: KeyLegendGroup[];
}
