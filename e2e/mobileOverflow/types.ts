/** A phone-sized viewport, in CSS pixels. */
export interface MobileViewport {
  /** A short name for the test titles. */
  name: string;
  width: number;
  height: number;
}

/** How wide a document is against the width it can show without scrolling sideways. */
export interface PageWidth {
  /** The width of the document, including anything that sticks out to the right. */
  scrollWidth: number;
  /** The width the document shows without scrolling sideways. */
  clientWidth: number;
}

/** An element that sticks out past the right edge of the viewport and is not clipped by a parent. */
export interface OverflowingElement {
  /** The element, as its tag, classes and id. */
  element: string;
  /** Its right edge, in CSS pixels from the left of the viewport. */
  right: number;
  /** The start of its text, to find it on the page. */
  text: string;
}

/** The horizontal overflow of one document: how much, and which elements cause it. */
export interface OverflowReport extends PageWidth {
  elements: OverflowingElement[];
}
