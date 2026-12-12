/**
 * The parts of `navigator` that tell the platform. A real `navigator` fits, and so does a plain
 * object in a test.
 */
export interface PlatformSource {
  /** The deprecated but universal platform string, such as `MacIntel` or `Win32`. */
  platform?: string;
  /** The user agent client hints, where the browser has them. */
  userAgentData?: { platform?: string };
}
