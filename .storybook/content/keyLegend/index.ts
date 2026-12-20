import keyLegend from './keyLegend.json';
import type { KeyLegendContent } from './types';

/** The typed key legend content. The compiler checks the JSON against {@link KeyLegendContent}. */
export const keyLegendContent: KeyLegendContent = keyLegend;

export type {
  KeyLegendContent,
  KeyLegendGroup,
  KeyLegendLabels,
  KeyLegendRow,
  KeyLegendSelection,
} from './types';
