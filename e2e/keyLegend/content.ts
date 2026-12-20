import type { KeyLegendContent } from '@content/keyLegend';
import keyLegend from '@content/keyLegend/keyLegend.json' with { type: 'json' };

/**
 * The key legend's content, read from the same JSON the legend renders, so the tests expect
 * exactly its titles and rows. The compiler checks the JSON against its type.
 */
export const keyLegendContent: KeyLegendContent = keyLegend;
