/** Fence languages that are shell commands, drawn as a terminal. */
export const TERMINAL_LANGUAGES: string[] = ['bash', 'sh', 'shell', 'zsh', 'console'];

/** The prefix of the class MDX puts on the `code` of a fenced block. */
export const LANGUAGE_CLASS_PREFIX = 'language-';

export const DEFAULT_LANGUAGE = 'text';

/** The prompt drawn before each terminal line. It is decoration, so copying leaves it out. */
export const TERMINAL_PROMPT = '$';

/** How long the copy button says "Copied", in milliseconds. */
export const COPIED_RESET_MS = 2000;

/** The copy button's text, and what it says after copying. */
export const COPY_LABEL = 'Copy';
export const COPIED_LABEL = 'Copied';

/** The header label of a terminal block. */
export const TERMINAL_LABEL = 'Terminal';
