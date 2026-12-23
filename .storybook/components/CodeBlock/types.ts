import type { ReactNode } from 'react';

export interface CodeBlockProps {
  /** The code, exactly as it is copied. */
  code: string;
  /** The language of the fence or the `Source` block, such as `bash` or `tsx`. */
  language?: string;
}

/** The props of the MDX `code` element: inline code, or a fenced block with `language-*`. */
export interface DocsCodeProps {
  className?: string;
  children?: ReactNode;
}

/** The props of the MDX `pre` element that wraps a fenced block. */
export interface DocsPreProps {
  children?: ReactNode;
}

/** The props of the copy button in a code block's header. */
export interface CopyButtonProps {
  /** The text written to the clipboard. */
  code: string;
  copyLabel: string;
  copiedLabel: string;
}
