import { afterEach, describe, expect, it } from 'vitest';
import { createKeynav } from '@core/createKeynav';
import { KeynavSelection, SelectMode } from '@core/enums';
import * as selectionEntry from '@selection';
import { createSelection } from '@selection';

const ITEMS = ['a', 'b', 'c', 'd'];

function createItems(options: Partial<Parameters<typeof createKeynav>[0]> = {}) {
  return createKeynav({ ids: ITEMS, selection: KeynavSelection.Multiple, ...options });
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('the selection entry', () => {
  it('exports createSelection and nothing else at runtime', () => {
    expect(Object.keys(selectionEntry)).toEqual(['createSelection']);
    expect(typeof createSelection).toBe('function');
  });

  it('makes a separate selection each time it is called', () => {
    const first = createSelection(['a']);
    const second = createSelection(['a']);
    first.set(['b']);
    expect(first).not.toBe(second);
    expect(second.selectedIds).toEqual(['a']);
  });

  it('turns selection on for a core controller when passed as selectionHandler', () => {
    const keynav = createItems({ selectionHandler: createSelection });
    keynav.select('b', SelectMode.Replace);
    keynav.select('d', SelectMode.Range);
    expect(keynav.selectedIds).toEqual(['b', 'c', 'd']);
    keynav.destroy();
  });

  it('is the only way core gets selection: without the handler nothing is selected', () => {
    const keynav = createItems({ defaultSelectedIds: ['a'] });
    keynav.select('b');
    expect(keynav.selectedIds).toEqual([]);
    keynav.destroy();
  });
});
