import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { KeyLegendGroup } from '@content/keyLegend';
import { KeyLegend } from './KeyLegend';

const LABELS = {
  heading: 'Keys',
  subtitle: 'Keys and what they do',
  keyColumn: 'Key',
  behaviorColumn: 'What it does',
  alternativeSeparator: 'or',
};

const GROUPS: KeyLegendGroup[] = [
  {
    title: 'First group',
    rows: [
      { keys: ['Down', 'Right'], behavior: 'Moves forward.' },
      { keys: ['Home'], behavior: 'Moves to the start.' },
    ],
  },
  { title: 'Second group', rows: [{ keys: ['Ctrl/Cmd+A'], behavior: 'Selects all.' }] },
];

describe('KeyLegend', () => {
  it('is a named region with a heading and a subtitle in its header', () => {
    render(<KeyLegend {...LABELS} groups={GROUPS} />);
    const region = screen.getByRole('region', { name: LABELS.heading });
    const heading = within(region).getByRole('heading', {
      level: 2,
      name: LABELS.heading,
    });
    expect(heading).toBeVisible();
    expect(heading.closest('header')).toHaveTextContent(LABELS.subtitle);
  });

  it('names the region after the story when a story name is given', () => {
    render(<KeyLegend {...LABELS} storyName='Grid' groups={GROUPS} />);
    expect(screen.getByRole('region', { name: 'Keys, Grid' })).toBeInTheDocument();
  });

  it('shows one named section per group, with its title as a heading', () => {
    render(<KeyLegend {...LABELS} groups={GROUPS} />);
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(2);
    expect(
      within(screen.getByRole('region', { name: 'First group' })).getByRole('heading', {
        level: 3,
        name: 'First group',
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Second group' })).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('puts every row in a list, with its keys and its behavior', () => {
    render(<KeyLegend {...LABELS} groups={GROUPS} />);
    const group = screen.getByRole('region', { name: 'First group' });
    const rows = within(group).getAllByRole('listitem');
    expect(rows).toHaveLength(2);
    expect(within(rows[1]).getByText('Home')).toBeInTheDocument();
    expect(within(rows[1]).getByText('Moves to the start.')).toBeInTheDocument();
  });

  it('draws each key as keycaps with its symbol, and names it for screen readers', () => {
    render(<KeyLegend {...LABELS} groups={GROUPS} />);
    const [first] = within(
      screen.getByRole('region', { name: 'First group' }),
    ).getAllByRole('listitem');
    expect(
      within(first)
        .getAllByRole('img')
        .map((combo) => combo.getAttribute('aria-label')),
    ).toEqual(['Down arrow', 'Right arrow']);
    expect(
      [...first.querySelectorAll('.doc-keycap__glyph')].map(
        (glyph) => glyph.textContent,
      ),
    ).toEqual(['\u2193', '\u2192']);
  });

  it('draws a combination as separate keycaps, with both platforms where a modifier differs', () => {
    render(<KeyLegend {...LABELS} groups={GROUPS} />);
    const [single] = within(
      screen.getByRole('region', { name: 'Second group' }),
    ).getAllByRole('listitem');
    expect([...single.querySelectorAll('kbd')].map((kbd) => kbd.textContent)).toEqual([
      '\u2318Cmd',
      'Ctrl',
      'A',
    ]);
    expect(within(single).getByRole('img')).toHaveAccessibleName(
      'Command on macOS or Control on Windows and Linux + A',
    );
  });

  it('shows each key as a key cap and puts the separator between alternatives only', () => {
    render(<KeyLegend {...LABELS} groups={GROUPS} />);
    const [first] = within(
      screen.getByRole('region', { name: 'First group' }),
    ).getAllByRole('listitem');
    const keys = first.querySelector('.key-legend__keys') as HTMLElement;
    expect(
      [...keys.querySelectorAll('[data-keys]')].map((c) => c.getAttribute('data-keys')),
    ).toEqual(['Down', 'Right']);
    expect(keys.textContent).toBe(`\u2193${LABELS.alternativeSeparator}\u2192`);

    const [single] = within(
      screen.getByRole('region', { name: 'Second group' }),
    ).getAllByRole('listitem');
    expect(single.querySelector('.key-legend__separator')).toBeNull();
  });

  it('is not in the tab order: nothing in it can take focus', () => {
    render(<KeyLegend {...LABELS} groups={GROUPS} />);
    const region = screen.getByRole('region', { name: LABELS.heading });
    expect(
      region.querySelectorAll('[tabindex], a, button, input, select, textarea'),
    ).toHaveLength(0);
  });

  it('renders nothing when there are no groups', () => {
    const { container } = render(<KeyLegend {...LABELS} groups={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
