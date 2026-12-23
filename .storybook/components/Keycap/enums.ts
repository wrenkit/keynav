/** How one step of a key combination is drawn. */
export enum KeyStepKindOptions {
  /** One keycap, such as Shift or the down arrow. */
  Key = 'key',
  /** One modifier that differs by platform, drawn as the macOS keycap, "/", then the Windows and Linux keycap. */
  Platform = 'platform',
  /** The four arrow keys, drawn as four arrow keycaps. */
  Arrows = 'arrows',
}
