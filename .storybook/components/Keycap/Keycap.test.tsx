import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Keycap } from './Keycap';

const glyphs = (container: HTMLElement) =>
  [...container.querySelectorAll('.doc-keycap__glyph')].map(
    (glyph) => glyph.textContent,
  );

describe('Keycap', () => {
  it('draws each key of a combination as its own keycap, separated by +', () => {
    const { container } = render(<Keycap keys='Shift+Tab' />);
    const caps = container.querySelectorAll('kbd');
    expect(caps).toHaveLength(2);
    expect([...caps].map((cap) => cap.textContent)).toEqual(['⇧Shift', '⇥Tab']);
    expect(container.querySelectorAll('.doc-keycaps__plus')).toHaveLength(1);
  });

  it('draws the arrow keys as arrow symbols', () => {
    const { container } = render(<Keycap keys='Down' />);
    expect(glyphs(container)).toEqual(['↓']);
    expect(container.querySelector('kbd')).toHaveTextContent('↓');
  });

  it('draws all four arrows for "Arrows"', () => {
    const { container } = render(<Keycap keys='Arrows' />);
    expect(glyphs(container)).toEqual(['↑', '↓', '←', '→']);
  });

  it('shows both platforms where a modifier differs, macOS first', () => {
    const { container } = render(<Keycap keys='Ctrl/Cmd+A' />);
    const caps = [...container.querySelectorAll('kbd')].map((cap) => cap.textContent);
    expect(caps).toEqual(['⌘Cmd', 'Ctrl', 'A']);
    expect(container.querySelector('.doc-keycaps__joiner')).toHaveTextContent('/');
  });

  it('gives the whole combination one accessible name with the full key names', () => {
    render(<Keycap keys='Shift+Tab' />);
    expect(screen.getByRole('img', { name: 'Shift + Tab' })).toBeInTheDocument();
  });

  it('names a platform modifier for both platforms', () => {
    render(<Keycap keys='Mod+Space' />);
    expect(
      screen.getByRole('img', {
        name: 'Command on macOS or Control on Windows and Linux + Space',
      }),
    ).toBeInTheDocument();
  });

  it('keeps the written keys on the combination, for tests and tooling', () => {
    render(<Keycap keys='Shift+F10' />);
    expect(screen.getByRole('img')).toHaveAttribute('data-keys', 'Shift+F10');
  });
});
