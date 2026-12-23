import { renderToString } from 'react-dom/server';
import { version } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Listbox } from '@test/integration/Listbox';
import { BASE_LISTBOX, SERVER_CASES } from '../serverRender/constants';
import { LAYOUT_EFFECT_SERVER_WARNING } from './constants';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.resetModules();
});

/** Everything React sent to `console.error` and `console.warn` during `run`. */
function recordLogs(run: () => string): { html: string; logs: string[] } {
  const logs: string[] = [];
  const record = (...args: unknown[]) => logs.push(args.map(String).join(' '));
  vi.spyOn(console, 'error').mockImplementation(record);
  vi.spyOn(console, 'warn').mockImplementation(record);
  return { html: run(), logs };
}

const layoutEffectWarnings = (logs: string[]) =>
  logs.filter((log) => log.includes(LAYOUT_EFFECT_SERVER_WARNING));

describe(`server detection with a document on React ${version}`, () => {
  it('runs with a jsdom document, as Node SSR with jsdom or happy-dom does', () => {
    expect(typeof document).toBe('object');
  });

  for (const { name, props } of SERVER_CASES) {
    it(`${name}: renderToString logs no useLayoutEffect warning`, () => {
      const { html, logs } = recordLogs(() =>
        renderToString(<Listbox {...BASE_LISTBOX} {...props} />),
      );
      expect(html).toContain('role="listbox"');
      expect(layoutEffectWarnings(logs)).toEqual([]);
    });
  }

  it('renderToString with window and document undefined logs no warning', async () => {
    vi.resetModules();
    vi.stubGlobal('window', undefined);
    vi.stubGlobal('document', undefined);
    const { createElement } = await import('react');
    const { renderToString: renderOnServer } = await import('react-dom/server');
    const { Listbox: ServerListbox } = await import('@test/integration/Listbox');
    expect(typeof document).toBe('undefined');

    const { logs } = recordLogs(() =>
      renderOnServer(createElement(ServerListbox, BASE_LISTBOX)),
    );
    expect(layoutEffectWarnings(logs)).toEqual([]);
    expect(logs).toEqual([]);
  });
});
