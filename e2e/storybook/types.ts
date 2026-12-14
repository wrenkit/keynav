/** Story args as a test sets them: Storybook reads them from the URL. */
export type StoryArgs = Record<string, string | number | boolean>;

/** The part of an entry in Storybook's `index.json` these tests read. */
export interface StoryIndexEntry {
  id: string;
  type: string;
}

/** The part of Storybook's `index.json` these tests read. */
export interface StoryIndex {
  entries: Record<string, StoryIndexEntry>;
}
