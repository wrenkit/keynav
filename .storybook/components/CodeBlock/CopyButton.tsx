import { useEffect, useState } from 'react';
import { COPIED_RESET_MS } from './constants';
import type { CopyButtonProps } from './types';

/** Copies the code, and says so for a moment. */
export function CopyButton({ code, copyLabel, copiedLabel }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), COPIED_RESET_MS);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button type='button' className='doc-code__copy' onClick={copy}>
      {copied ? copiedLabel : copyLabel}
    </button>
  );
}
