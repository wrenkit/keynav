import { DEFAULT_TYPEAHEAD_TIMEOUT_MS } from '@core/typeahead/constants';
import { playgroundContent } from '../playground';
import type { TypeaheadCase } from './types';

/** The items the Playground renders, in document order. */
export const { items: ITEMS } = playgroundContent;

export const PLAYGROUND_STORY_ID = 'react-usekeynav--playground';

/** Tab enters on the first item. */
export const FIRST_ITEM = 0;

/**
 * Typed text is cut from the labels in the story's content, so no label is repeated here. The
 * items are Inbox, Drafts, Sent, Starred, Archive, Spam, Trash, Travel, Receipts, Projects,
 * Family and Read later, so: one letter from Sent finds the first S item after the current one,
 * two letters from Spam pick Spam over Sent and Starred, and four from Travel pick Travel over
 * Trash.
 */
export const SENT = 2;
export const STARRED = 3;
export const SPAM = 5;
export const TRASH = 6;
export const TRAVEL = 7;
export const PROJECTS = 9;

/** The same letter pressed again, quickly, moves on to the next item that starts with it. */
export const LETTER_CYCLE: number[] = [SENT, STARRED, SPAM, SENT];

export const PREFIX_CASES: TypeaheadCase[] = [
  { from: SPAM, length: 2, expected: SPAM },
  { from: TRAVEL, length: 4, expected: TRAVEL },
  { from: TRAVEL, length: 2, expected: TRASH },
];

/** Wait longer than the typed prefix is kept, so the next letter starts a new search. */
export const PAUSE_MS = DEFAULT_TYPEAHEAD_TIMEOUT_MS + 200;
