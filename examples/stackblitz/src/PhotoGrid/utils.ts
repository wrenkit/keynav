import type { Photo } from './types';

/** The tile height as a CSS length. */
export function getTileHeight({ height }: Photo): string {
  return `${height}px`;
}
