import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Listbox } from '@test/integration/Listbox';
import { watchBrowserGlobals } from '@test/watchBrowserGlobals';
import type { BrowserGlobalsWatch } from '@test/watchBrowserGlobals';
import { OpenDialog } from '../OpenDialog';
import { BASE_LISTBOX, DIALOG_BUTTON_LABEL, SERVER_CASES } from './constants';

let watch: BrowserGlobalsWatch;

beforeEach(() => {
  watch = watchBrowserGlobals();
});

afterEach(() => {
  watch.stop();
  vi.restoreAllMocks();
});

describe('on the server there is no window and no document', () => {
  it('the test really runs without them', () => {
    watch.stop();
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
    expect(typeof ResizeObserver).toBe('undefined');
    expect(typeof HTMLElement).toBe('undefined');
  });
});

describe('useKeynav renders on the server', () => {
  for (const { name, props } of SERVER_CASES) {
    it(`${name}: reads no browser global and logs nothing`, () => {
      const error = vi.spyOn(console, 'error');
      const warn = vi.spyOn(console, 'warn');

      const html = renderToString(<Listbox {...BASE_LISTBOX} {...props} />);

      expect(html).toContain('role="listbox"');
      expect(html.match(/tabindex="0"/g)).toHaveLength(1);
      expect(watch.touched).toEqual([]);
      expect(error).not.toHaveBeenCalled();
      expect(warn).not.toHaveBeenCalled();
    });

    it(`${name}: renders the same markup every time`, () => {
      const first = renderToString(<Listbox {...BASE_LISTBOX} {...props} />);
      expect(renderToString(<Listbox {...BASE_LISTBOX} {...props} />)).toBe(first);
    });
  }

  it('renders the same markup inside Strict Mode', () => {
    expect(
      renderToString(
        <StrictMode>
          <Listbox {...BASE_LISTBOX} />
        </StrictMode>,
      ),
    ).toBe(renderToString(<Listbox {...BASE_LISTBOX} />));
  });
});

describe('useFocusTrap renders on the server', () => {
  it('an enabled dialog: reads no browser global and logs nothing', () => {
    const error = vi.spyOn(console, 'error');
    const warn = vi.spyOn(console, 'warn');

    const html = renderToString(<OpenDialog buttonLabel={DIALOG_BUTTON_LABEL} />);

    expect(html).toContain(DIALOG_BUTTON_LABEL);
    expect(watch.touched).toEqual([]);
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });

  it('a disabled dialog and one with a return-focus choice render the same markup', () => {
    const enabled = renderToString(<OpenDialog buttonLabel={DIALOG_BUTTON_LABEL} />);
    expect(
      renderToString(<OpenDialog buttonLabel={DIALOG_BUTTON_LABEL} enabled={false} />),
    ).toBe(enabled);
    expect(
      renderToString(
        <OpenDialog buttonLabel={DIALOG_BUTTON_LABEL} returnFocus={false} />,
      ),
    ).toBe(enabled);
    expect(watch.touched).toEqual([]);
  });
});
