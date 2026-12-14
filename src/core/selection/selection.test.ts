import { describe, expect, it } from 'vitest';
import { KeynavSelection, SelectMode } from '../enums';
import { createSelection } from './selection';
import type { SelectionContext } from './types';

const IDS = ['a', 'b', 'c', 'd', 'e'];

function multiple(overrides: Partial<SelectionContext> = {}): SelectionContext {
  return {
    ids: IDS,
    disabled: new Set(),
    selection: KeynavSelection.Multiple,
    ...overrides,
  };
}

function single(overrides: Partial<SelectionContext> = {}): SelectionContext {
  return multiple({ selection: KeynavSelection.Single, ...overrides });
}

/** Selects, then commits what it proposes, as the controller does when uncontrolled. */
function pick(
  selection: ReturnType<typeof createSelection>,
  id: string,
  mode: SelectMode,
  context: SelectionContext,
) {
  const next = selection.select(id, mode, context);
  selection.set(next);
  return next;
}

describe('a new selection', () => {
  it('is empty with no anchor', () => {
    const selection = createSelection();
    expect(selection.selectedIds).toEqual([]);
    expect(selection.anchorId).toBeNull();
  });

  it('starts from the ids it is given', () => {
    expect(createSelection(['b', 'c']).selectedIds).toEqual(['b', 'c']);
  });

  it('copies the ids it is given, so changing them later changes nothing', () => {
    const ids = ['b'];
    const selection = createSelection();
    selection.set(ids);
    ids.push('c');
    expect(selection.selectedIds).toEqual(['b']);
  });

  it('keeps the same array until the ids change', () => {
    const selection = createSelection(['b']);
    const first = selection.selectedIds;
    selection.set(['b']);
    expect(selection.selectedIds).toBe(first);
    selection.set(['c']);
    expect(selection.selectedIds).not.toBe(first);
    expect(selection.selectedIds).toEqual(['c']);
  });
});

describe('differs', () => {
  it('is false for the same ids in the same order and true otherwise', () => {
    const selection = createSelection(['b', 'c']);
    expect(selection.differs(['b', 'c'])).toBe(false);
    expect(selection.differs(['c', 'b'])).toBe(true);
    expect(selection.differs(['b'])).toBe(true);
    expect(selection.differs([])).toBe(true);
    expect(createSelection().differs([])).toBe(false);
  });

  it('does not change the selection', () => {
    const selection = createSelection(['b']);
    selection.differs(['c']);
    expect(selection.selectedIds).toEqual(['b']);
  });
});

describe('select in multiple mode', () => {
  it('replaces the selection and sets the anchor', () => {
    const selection = createSelection(['a', 'c']);
    expect(selection.select('b', SelectMode.Replace, multiple())).toEqual(['b']);
    expect(selection.anchorId).toBe('b');
  });

  it('selects the range from the anchor to the id: b then d gives b, c, d with anchor b', () => {
    const selection = createSelection();
    pick(selection, 'b', SelectMode.Replace, multiple());
    expect(pick(selection, 'd', SelectMode.Range, multiple())).toEqual(['b', 'c', 'd']);
    expect(selection.selectedIds).toEqual(['b', 'c', 'd']);
    expect(selection.anchorId).toBe('b');
  });

  it('changes the range from the same anchor, in either direction', () => {
    const selection = createSelection();
    pick(selection, 'c', SelectMode.Replace, multiple());
    pick(selection, 'e', SelectMode.Range, multiple());
    expect(pick(selection, 'a', SelectMode.Range, multiple())).toEqual(['a', 'b', 'c']);
    expect(selection.anchorId).toBe('c');
  });

  it('replaces the whole selection with the range from the latest anchor, dropping what was outside it', () => {
    const selection = createSelection();
    pick(selection, 'a', SelectMode.Replace, multiple());
    pick(selection, 'e', SelectMode.Toggle, multiple());
    // The toggle of e moved the anchor to e, so the range is b to e and a is dropped.
    expect(pick(selection, 'b', SelectMode.Range, multiple())).toEqual([
      'b',
      'c',
      'd',
      'e',
    ]);
  });

  it('skips disabled ids in a range', () => {
    const context = multiple({ disabled: new Set(['c']) });
    const selection = createSelection();
    pick(selection, 'a', SelectMode.Replace, context);
    expect(pick(selection, 'e', SelectMode.Range, context)).toEqual([
      'a',
      'b',
      'd',
      'e',
    ]);
  });

  it('acts as replace when there is no anchor, and makes the id the anchor', () => {
    const selection = createSelection(['a']);
    expect(selection.select('d', SelectMode.Range, multiple())).toEqual(['d']);
    expect(selection.anchorId).toBe('d');
  });

  it('acts as replace when the anchor is no longer in the list', () => {
    const selection = createSelection();
    pick(selection, 'b', SelectMode.Replace, multiple());
    const shorter = multiple({ ids: ['a', 'c', 'd'] });
    expect(selection.select('d', SelectMode.Range, shorter)).toEqual(['d']);
    expect(selection.anchorId).toBe('d');
  });

  it('adds an id with toggle and moves the anchor to it', () => {
    const selection = createSelection();
    pick(selection, 'a', SelectMode.Replace, multiple());
    expect(pick(selection, 'c', SelectMode.Toggle, multiple())).toEqual(['a', 'c']);
    expect(selection.anchorId).toBe('c');
  });

  it('removes a selected id with toggle and still sets the anchor to it', () => {
    const selection = createSelection();
    pick(selection, 'b', SelectMode.Replace, multiple());
    pick(selection, 'c', SelectMode.Toggle, multiple());
    expect(pick(selection, 'c', SelectMode.Toggle, multiple())).toEqual(['b']);
    expect(selection.anchorId).toBe('c');
  });

  it('puts the result of a toggle in list order', () => {
    const selection = createSelection(['d']);
    expect(selection.select('b', SelectMode.Toggle, multiple())).toEqual(['b', 'd']);
  });

  it('never selects a disabled or unknown id, and leaves the anchor alone', () => {
    const context = multiple({ disabled: new Set(['b']) });
    const selection = createSelection(['a']);
    pick(selection, 'a', SelectMode.Replace, context);
    for (const mode of [SelectMode.Replace, SelectMode.Toggle, SelectMode.Range]) {
      expect(selection.select('b', mode, context)).toEqual(['a']);
      expect(selection.select('x', mode, context)).toEqual(['a']);
    }
    expect(selection.anchorId).toBe('a');
  });

  it('proposes without committing: the selection changes only when set is called', () => {
    const selection = createSelection();
    selection.select('b', SelectMode.Replace, multiple());
    expect(selection.selectedIds).toEqual([]);
  });
});

describe('select in single mode', () => {
  it('replaces the selection, whatever the mode', () => {
    for (const mode of [SelectMode.Replace, SelectMode.Range]) {
      const selection = createSelection(['a']);
      expect(selection.select('c', mode, single())).toEqual(['c']);
      expect(selection.anchorId).toBe('c');
    }
  });

  it('keeps the id selected when a range or a replace picks it again', () => {
    const selection = createSelection();
    pick(selection, 'b', SelectMode.Replace, single());
    expect(selection.select('b', SelectMode.Range, single())).toEqual(['b']);
    expect(selection.select('b', SelectMode.Replace, single())).toEqual(['b']);
  });

  it('toggles the one id on and off', () => {
    const selection = createSelection();
    expect(pick(selection, 'b', SelectMode.Toggle, single())).toEqual(['b']);
    expect(pick(selection, 'c', SelectMode.Toggle, single())).toEqual(['c']);
    expect(pick(selection, 'c', SelectMode.Toggle, single())).toEqual([]);
  });

  it('never holds more than one id', () => {
    const selection = createSelection();
    for (const id of IDS) {
      for (const mode of [SelectMode.Replace, SelectMode.Toggle, SelectMode.Range]) {
        expect(pick(selection, id, mode, single()).length).toBeLessThanOrEqual(1);
      }
    }
  });
});

describe('select with selection none', () => {
  it('is a no-op in every mode and leaves the anchor', () => {
    const context = multiple({ selection: KeynavSelection.None });
    const selection = createSelection();
    for (const mode of [SelectMode.Replace, SelectMode.Toggle, SelectMode.Range]) {
      expect(selection.select('b', mode, context)).toEqual([]);
    }
    expect(selection.selectAll(context)).toEqual([]);
    expect(selection.anchorId).toBeNull();
  });
});

describe('selectAll', () => {
  it('selects every enabled id in multiple mode and keeps the anchor', () => {
    const context = multiple({ disabled: new Set(['b', 'd']) });
    const selection = createSelection();
    pick(selection, 'c', SelectMode.Replace, context);
    expect(selection.selectAll(context)).toEqual(['a', 'c', 'e']);
    expect(selection.anchorId).toBe('c');
  });

  it('does nothing in single mode', () => {
    expect(createSelection(['b']).selectAll(single())).toEqual(['b']);
  });
});

describe('clear', () => {
  it('empties the selection and forgets the anchor', () => {
    const selection = createSelection();
    pick(selection, 'b', SelectMode.Replace, multiple());
    expect(selection.clear()).toEqual([]);
    expect(selection.anchorId).toBeNull();
  });
});

describe('reconcile', () => {
  it('drops ids that left the list', () => {
    const selection = createSelection(['b', 'd']);
    expect(selection.reconcile(multiple({ ids: ['a', 'b', 'c'] }))).toEqual(['b']);
  });

  it('resets an anchor that no longer exists, and keeps one that does', () => {
    const selection = createSelection();
    pick(selection, 'd', SelectMode.Replace, multiple());
    selection.reconcile(multiple({ ids: ['a', 'b', 'd'] }));
    expect(selection.anchorId).toBe('d');
    selection.reconcile(multiple({ ids: ['a', 'b'] }));
    expect(selection.anchorId).toBeNull();
  });

  it('trims to one id when the mode becomes single, and to none for none', () => {
    const selection = createSelection(['b', 'd']);
    expect(selection.reconcile(single())).toEqual(['b']);
    expect(selection.reconcile(multiple({ selection: KeynavSelection.None }))).toEqual(
      [],
    );
  });

  it('clears the anchor when the mode becomes none', () => {
    const selection = createSelection();
    pick(selection, 'b', SelectMode.Replace, multiple());
    selection.reconcile(multiple({ selection: KeynavSelection.None }));
    expect(selection.anchorId).toBeNull();
  });

  it('keeps the order of the ids it keeps', () => {
    expect(createSelection(['d', 'b']).reconcile(multiple())).toEqual(['d', 'b']);
  });
});
