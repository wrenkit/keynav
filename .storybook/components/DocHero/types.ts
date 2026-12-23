/** A link on the hero: where it goes and what it says. */
export interface DocHeroAction {
  href: string;
  label: string;
  /** The first action is drawn as the main button. */
  primary?: boolean;
}

export interface DocHeroProps {
  /** A short label above the title, such as the package name. */
  eyebrow?: string;
  title: string;
  lead: string;
  actions?: DocHeroAction[];
  /** A smaller banner for the inner guide pages. */
  compact?: boolean;
}
