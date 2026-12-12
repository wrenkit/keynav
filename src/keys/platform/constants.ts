/**
 * Platform names of Apple systems, matched at the start of the name, ignoring case: `MacIntel`,
 * `macOS`, `iPhone`, `iPad` and `iPod`. They use Cmd (Meta) where other systems use Ctrl.
 */
export const APPLE_PLATFORM_PATTERN = /^(mac|iphone|ipad|ipod)/i;
