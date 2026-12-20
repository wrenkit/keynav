import type { Photo } from '../PhotoGrid';

/** The text and the photos of the example page. */
export interface ExampleContent {
  title: string;
  intro: string;
  gridLabel: string;
  openedLabel: string;
  nothingOpened: string;
  photos: Photo[];
}
