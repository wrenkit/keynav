import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { KeyLegendGroup } from '@content/keyLegend';
import { KeyLegend } from './KeyLegend';

const LABELS = {
  heading: 'Keys',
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
  it('is a named region with a heading', () => {
    render(<KeyLegend {...LABELS} groups={GROUPS} />);
    const region = screen.getByRole('region', { name: LABELS.heading });
    expect(within(region).getByRole('heading', { name: LABELS.heading })).toBeVisible();
  });

  it('shows one table per group, named by its title', () => {
    render(<KeyLegend {...LABELS} groups={GROUPS} />);
    expect(screen.getAllByRole('table').map((table) => table.textContent)).toHaveLength(
      2,
    );
    expect(screen.getByRole('table', { name: 'First group' })).toBeInTheDocument();
    expect(screen.getByRole('table', { name: 'Second group' })).toBeInTheDocument();
  });

  it('gives each table the two column headers', () => {
    render(<KeyLegend {...LABELS} groups={GROUPS} />);
    const table = screen.getByRole('table', { name: 'First group' });
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((header) => header.textContent),
    ).toEqual([LABELS.keyColumn, LABELS.behaviorColumn]);
  });

  it('puts every row in a table, with its keys and its behavior', () => {
    render(<KeyLegend {...LABELS} groups={GROUPS} />);
    const table = screen.getByRole('table', { name: 'First group' });
    const rows = within(table).getAllByRole('row').slice(1);
    expect(rows).toHaveLength(2);
    expect(within(rows[1]).getByText('Home')).toBeInTheDocument();
    expect(within(rows[1]).getByText('Moves to the start.')).toBeInTheDocument();
  });

  it('shows each key as a key cap and puts the separator between alternatives only', () => {
    render(<KeyLegend {...LABELS} groups={GROUPS} />);
    const [first] = within(screen.getByRole('table', { name: 'First group' }))
      .getAllByRole('row')
      .slice(1);
    const keyCell = within(first).getAllByRole('cell')[0];
    expect([...keyCell.querySelectorAll('kbd')].map((kbd) => kbd.textContent)).toEqual([
      'Down',
      'Right',
    ]);
    expect(keyCell.textContent).toBe(`Down${LABELS.alternativeSeparator}Right`);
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
