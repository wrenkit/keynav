import type { PlaygroundContent } from '@content/playground';
import playground from '@content/playground/playground.json' with { type: 'json' };

/**
 * The Playground story's content, read from the same JSON the story renders, so the tests
 * expect exactly its ids and text. The compiler checks the JSON against its type.
 */
export const playgroundContent: PlaygroundContent = playground;
