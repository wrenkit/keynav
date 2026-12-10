/** The globals that exist only in a browser and that server-safe code must not read. */
export const BROWSER_GLOBALS: string[] = ['window', 'document', 'ResizeObserver'];
