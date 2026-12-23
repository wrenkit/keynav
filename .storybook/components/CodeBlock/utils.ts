import { isValidElement } from 'react';
import type { ReactNode } from 'react';
import { LANGUAGE_CLASS_PREFIX, TERMINAL_LANGUAGES } from './constants';

export function isTerminalLanguage(language: string): boolean {
  return TERMINAL_LANGUAGES.includes(language.toLowerCase());
}

/** The language of a fenced block, from its `language-xxx` class, or undefined for inline code. */
export function readLanguage(className: string | undefined): string | undefined {
  return className
    ?.split(' ')
    .find((name) => name.startsWith(LANGUAGE_CLASS_PREFIX))
    ?.slice(LANGUAGE_CLASS_PREFIX.length);
}

/** The text of MDX children, which is a string or an array of strings for a code block. */
export function readText(children: ReactNode): string {
  if (typeof children === 'string') return children;
  if (Array.isArray(children)) return children.map(readText).join('');
  if (isValidElement<{ children?: ReactNode }>(children))
    return readText(children.props.children);
  return '';
}

/** The lines of a terminal block, without the trailing newline of the fence. */
export function splitLines(code: string): string[] {
  return code.replace(/\n$/, '').split('\n');
}
