import type { APIRequestContext, Page } from '@playwright/test';
import {
  BLANK_AREA,
  BOOLEAN_ARG_PREFIX,
  DOCS_ENTRY_TYPE,
  STORY_ENTRY_TYPE,
  STORY_INDEX_FILE,
  STORY_PAGE,
} from './constants';
import type { StoryArgs, StoryIndex, StoryIndexEntry } from './types';

/** One arg the way Storybook reads it from the URL. Booleans are marked with a prefix. */
function encodeArg(name: string, value: string | number | boolean): string {
  return `${name}:${typeof value === 'boolean' ? `${BOOLEAN_ARG_PREFIX}${value}` : value}`;
}

/** The address, relative to the server root, of one story rendered on its own. */
export function getStoryUrl(id: string, args: StoryArgs = {}): string {
  const query = new URLSearchParams({ viewMode: 'story', id });
  const encoded = Object.entries(args).map(([name, value]) => encodeArg(name, value));
  if (encoded.length > 0) query.set('args', encoded.join(';'));
  return `${STORY_PAGE}?${query}`;
}

/** Every entry, story or docs page, in the story index of the static build. */
async function readIndexEntries(
  request: APIRequestContext,
): Promise<StoryIndexEntry[]> {
  const response = await request.get(STORY_INDEX_FILE);
  const { entries } = (await response.json()) as StoryIndex;
  return Object.values(entries);
}

/** The address, relative to the server root, of one docs page rendered on its own. */
export function getDocsUrl(id: string): string {
  return `${STORY_PAGE}?${new URLSearchParams({ viewMode: 'docs', id })}`;
}

/** The id of every entry, story or docs page, in the static build. */
export async function readIndexIds(request: APIRequestContext): Promise<string[]> {
  return (await readIndexEntries(request)).map(({ id }) => id);
}

/** The id of every docs page in the static build, read from its story index over HTTP. */
export async function readDocsIds(request: APIRequestContext): Promise<string[]> {
  return (await readIndexEntries(request))
    .filter(({ type }) => type === DOCS_ENTRY_TYPE)
    .map(({ id }) => id);
}

/** The id of every story in the static build, read from its story index over HTTP. */
export async function readStoryIds(request: APIRequestContext): Promise<string[]> {
  return (await readIndexEntries(request))
    .filter(({ type }) => type === STORY_ENTRY_TYPE)
    .map(({ id }) => id);
}

/**
 * Opens a story and leaves the page with no element focused and the next Tab at the top.
 *
 * Every story has a play function that presses Tab once it has rendered, so focus is on the
 * first item when the page settles. This waits for that, then clicks the margin so each test
 * starts from the same place and sends its own keys.
 */
export async function openStory(
  page: Page,
  id: string,
  args: StoryArgs = {},
): Promise<void> {
  await page.goto(getStoryUrl(id, args));
  await page.waitForFunction(() => document.activeElement !== document.body);
  await page.mouse.click(BLANK_AREA.x, BLANK_AREA.y);
}
