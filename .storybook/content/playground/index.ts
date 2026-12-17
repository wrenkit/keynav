import playground from './playground.json';
import type { PlaygroundContent } from './types';

/** The typed Playground content. The compiler checks the JSON against {@link PlaygroundContent}. */
export const playgroundContent: PlaygroundContent = playground;

export type {
  PlaygroundActionsLog,
  PlaygroundContent,
  PlaygroundControls,
  PlaygroundDemoContent,
  PlaygroundEditField,
  PlaygroundItem,
  PlaygroundReadout,
  PlaygroundTile,
} from './types';
