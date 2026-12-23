import { Source } from '@storybook/addon-docs/blocks';
import { useIsDarkTheme } from './useIsDarkTheme';
import { CopyButton } from './CopyButton';
import {
  COPIED_LABEL,
  COPY_LABEL,
  DEFAULT_LANGUAGE,
  TERMINAL_LABEL,
  TERMINAL_PROMPT,
} from './constants';
import type { CodeBlockProps } from './types';
import { isTerminalLanguage, splitLines } from './utils';

/**
 * One code block: a single container with a header bar that names the language and holds the copy
 * button. Shell commands are drawn as a terminal, with a prompt before each line that is not part
 * of the copied text.
 */
export function CodeBlock({ code, language = DEFAULT_LANGUAGE }: CodeBlockProps) {
  const terminal = isTerminalLanguage(language);
  const dark = useIsDarkTheme();
  const text = code.replace(/\n$/, '');

  return (
    <div className={terminal ? 'doc-code doc-code--terminal' : 'doc-code'}>
      <div className='doc-code__bar'>
        <span className='doc-code__language'>
          {terminal ? TERMINAL_LABEL : language}
        </span>
        <CopyButton code={text} copyLabel={COPY_LABEL} copiedLabel={COPIED_LABEL} />
      </div>
      {terminal ? (
        <pre className='doc-code__terminal'>
          <code>
            {splitLines(text).map((line, index) => (
              <span key={`${index}-${line}`} className='doc-code__line'>
                <span className='doc-code__prompt' aria-hidden='true'>
                  {TERMINAL_PROMPT}
                </span>
                {line}
                {'\n'}
              </span>
            ))}
          </code>
        </pre>
      ) : (
        <div className='doc-code__body'>
          <Source code={text} language={language} copyable={false} dark={dark} />
        </div>
      )}
    </div>
  );
}
