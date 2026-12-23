/** One card that links to a docs page or a live demo. */
export interface EntryCard {
  href: string;
  title: string;
  description: string;
  /** A short tag, such as "Guide" or "Live demo". */
  tag?: string;
}

export interface EntryCardGridProps {
  label: string;
  cards: EntryCard[];
}
