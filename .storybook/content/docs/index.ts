import type { DocsContent } from './types';
import docsContent from './docsContent.json' with { type: 'json' };

/** The guide pages' visual content, checked against its type by the compiler. */
export const docs: DocsContent = docsContent;
export type { DocsContent } from './types';
