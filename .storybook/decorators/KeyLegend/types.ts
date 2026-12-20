import type { KeyLegendGroup, KeyLegendLabels } from '@content/keyLegend';

/** What the legend reads from a story: its title and the args the Controls panel sets. */
export interface LegendStory {
  title: string;
  args: Record<string, unknown>;
}

/** The legend's props: the labels, the groups to show, and the story it sits under. */
export interface KeyLegendProps extends KeyLegendLabels {
  groups: KeyLegendGroup[];
  /**
   * The name of the story the legend sits under. It is added to the region's accessible name,
   * hidden from sight, so two legends on one docs page are not two landmarks with one name.
   */
  storyName?: string;
}
