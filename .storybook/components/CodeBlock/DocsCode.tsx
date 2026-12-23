import { CodeBlock } from './CodeBlock';
import { DEFAULT_LANGUAGE } from './constants';
import type { DocsCodeProps, DocsPreProps } from './types';
import { readLanguage, readText } from './utils';

/** The MDX `code` element: inline code stays inline, and a fenced block becomes a CodeBlock. */
export function DocsCode({ className, children }: DocsCodeProps) {
  const language = readLanguage(className);
  const text = readText(children);
  const block = language !== undefined || /[\n\r]/.test(text);
  if (!block) return <code className={className}>{children}</code>;
  return <CodeBlock code={text} language={language ?? DEFAULT_LANGUAGE} />;
}

/** The MDX `pre` element. It only unwraps its block, because the CodeBlock draws the container. */
export function DocsPre({ children }: DocsPreProps) {
  return <>{children}</>;
}
