import type { KeyLegendGroup, KeyLegendLabels } from '@content/keyLegend';
import type { KeyLegendGroupOptions } from './enums';

/** What the legend reads from a story: its title and name, and the args the Controls panel sets. */
export interface LegendStory {
  title: string;
  name?: string;
  args: Record<string, unknown>;
  /**
   * The groups the story asks for, from `parameters.keyLegend`. When set, they replace every
   * other rule, so a playground shows only the keys its own demo uses.
   */
  groups?: readonly KeyLegendGroupOptions[];
}

/** The legend's props: the labels, the groups to show, and the story it sits above. */
export interface KeyLegendProps extends Omit<KeyLegendLabels, 'subtitle'> {
  subtitle?: string;
  groups: KeyLegendGroup[];
  /**
   * The name of the story the legend sits above. It is added to the region's accessible name,
   * hidden from sight, so two legends on one docs page are not two landmarks with one name.
   */
  storyName?: string;
}
