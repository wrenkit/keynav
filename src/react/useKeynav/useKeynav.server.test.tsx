// @vitest-environment node
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { KeynavLayout, KeynavSelection } from '@core/enums';
import { useKeynav } from './useKeynav';
import type { UseKeynavOptions } from './types';

function Collection(props: UseKeynavOptions) {
  const nav = useKeynav(props);
  return (
    <ul {...nav.containerProps}>
      {props.ids.map((id) => (
        <li key={id} {...nav.getItemProps(id)}>
          {id}
        </li>
      ))}
    </ul>
  );
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('useKeynav on the server', () => {
  it('renders without window or document and without warnings', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
    const error = vi.spyOn(console, 'error');
    const warn = vi.spyOn(console, 'warn');

    const html = renderToString(<Collection ids={['a', 'b']} />);

    expect(html).toBe('<ul><li tabindex="0">a</li><li tabindex="-1">b</li></ul>');
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });

  it('renders the default and the controlled focused item', () => {
    expect(renderToString(<Collection ids={['a', 'b']} defaultFocusedId='b' />)).toBe(
      '<ul><li tabindex="-1">a</li><li tabindex="0" data-focused="">b</li></ul>',
    );
    expect(renderToString(<Collection ids={['a', 'b']} focusedId='a' />)).toBe(
      '<ul><li tabindex="0" data-focused="">a</li><li tabindex="-1">b</li></ul>',
    );
  });

  it('renders grid ARIA indices from the columns option', () => {
    const html = renderToString(
      <Collection ids={['1', '2', '3']} layout={KeynavLayout.Grid} columns={2} />,
    );
    expect(html).toContain(
      '<li tabindex="-1" aria-rowindex="2" aria-colindex="1">3</li>',
    );
  });

  it('renders aria-selected from defaultSelectedIds', () => {
    const html = renderToString(
      <Collection
        ids={['a', 'b']}
        selection={KeynavSelection.Multiple}
        defaultSelectedIds={['b']}
      />,
    );
    expect(html).toBe(
      '<ul><li tabindex="0" aria-selected="false">a</li><li tabindex="-1" aria-selected="true">b</li></ul>',
    );
  });
});
