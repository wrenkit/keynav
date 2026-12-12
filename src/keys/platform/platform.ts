import { APPLE_PLATFORM_PATTERN } from './constants';
import type { PlatformSource } from './types';

/**
 * Whether the platform is an Apple system, where Cmd (Meta) takes the place of Ctrl. It prefers
 * `userAgentData.platform` and falls back to `platform`.
 *
 * `navigator` is read when this is called, never when the module loads, so importing it on the
 * server is safe, and it is `false` there. Pass `source` to decide from something else, which is
 * how tests simulate a platform.
 */
export function isMacPlatform(
  source: PlatformSource | undefined = globalThis.navigator,
): boolean {
  const name = source?.userAgentData?.platform || source?.platform || '';
  return APPLE_PLATFORM_PATTERN.test(name);
}
