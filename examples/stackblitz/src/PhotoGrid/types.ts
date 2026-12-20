/** One photo of the wall. `height` is in pixels, so the tiles are uneven like a masonry wall. */
export interface Photo {
  id: string;
  name: string;
  height: number;
}

export interface PhotoGridProps {
  photos: Photo[];
  /** The accessible name of the list. */
  label: string;
  /** Called with the id of the focused photo when the user presses Enter. */
  onOpen: (id: string) => void;
}
