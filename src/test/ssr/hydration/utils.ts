import { act } from '@testing-library/react';
import type { ReactElement } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { vi } from 'vitest';
import type { HydrationRun, LoadElement } from './types';

/**
 * The markup a server would send for an element. The element and every module behind it load
 * again with `document` undefined, as they do on a real server, so the hook picks the same
 * effects it picks there; the test's own modules, and its `document`, are put back afterwards.
 */
export async function renderServerMarkup(load: LoadElement): Promise<string> {
  vi.resetModules();
  vi.stubGlobal('document', undefined);
  try {
    const element = await load();
    const { renderToString } = await import('react-dom/server');
    return renderToString(element);
  } finally {
    vi.unstubAllGlobals();
    vi.resetModules();
  }
}

/**
 * Puts server markup in the page and hydrates it with the client element, recording what React
 * logs and which errors it recovered from.
 */
export async function hydrateMarkup(
  html: string,
  element: ReactElement,
): Promise<HydrationRun> {
  const container = document.createElement('div');
  container.innerHTML = html;
  document.body.append(container);
  const serverElements = [...container.querySelectorAll('*')];
  const logs: string[] = [];
  const recoverableErrors: unknown[] = [];
  const record = (...args: unknown[]) => logs.push(args.map(String).join(' '));
  vi.spyOn(console, 'error').mockImplementation(record);
  vi.spyOn(console, 'warn').mockImplementation(record);
  let root!: HydrationRun['root'];
  await act(async () => {
    root = hydrateRoot(container, element, {
      onRecoverableError: (error) => recoverableErrors.push(error),
    });
  });
  return { container, root, html, serverElements, logs, recoverableErrors };
}
