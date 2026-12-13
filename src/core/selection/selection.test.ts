import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { KeyboardKey } from '@keys/KeyboardKey';
import { KeynavSelection, SelectMode, SelectionModel } from '../enums';
import { createSelection } from './selection';
import type { SelectionContext, SelectionKeyContext } from './types';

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

describe('handleKey', () => {
  const PLATFORMS = [
    {
      name: 'macOS',
      platform: 'MacIntel',
      command: { metaKey: true },
      other: { ctrlKey: true },
    },
    {
      name: 'Windows',
      platform: 'Win32',
      command: { ctrlKey: true },
      other: { metaKey: true },
    },
  ];

  function keydown(key: string, init: KeyboardEventInit = {}) {
    return new KeyboardEvent('keydown', {
      key,
      code: key === ' ' ? KeyboardKey.Space : key,
      ...init,
    });
  }

  function keyContext(
    overrides: Partial<SelectionKeyContext> = {},
  ): SelectionKeyContext {
    return { ...multiple(), currentId: 'a', ...overrides };
  }

  /** Moves from `currentId` to `targetId` with the key, committing what is proposed. */
  function move(
    selection: ReturnType<typeof createSelection>,
    event: KeyboardEvent,
    targetId: string | null,
    context: SelectionKeyContext,
  ) {
    const next = selection.handleKey(event, targetId, context);
    if (next) selection.set(next);
    return next;
  }

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('does nothing in single and none mode, whatever the key', () => {
    const selection = createSelection(['b']);
    for (const mode of [KeynavSelection.Single, KeynavSelection.None]) {
      const context = keyContext({ selection: mode });
      expect(
        selection.handleKey(keydown('ArrowDown', { shiftKey: true }), 'b', context),
      ).toBeUndefined();
      expect(
        selection.handleKey(keydown('a', { ctrlKey: true }), null, context),
      ).toBeUndefined();
      expect(
        selection.handleKey(keydown(' ', { shiftKey: true }), null, context),
      ).toBeUndefined();
    }
  });

  it('uses the replace model when no model is given or when it is replace', () => {
    for (const selectionModel of [undefined, SelectionModel.Replace]) {
      const selection = createSelection();
      expect(
        selection.handleKey(keydown('ArrowDown'), 'b', keyContext({ selectionModel })),
      ).toEqual(['b']);
    }
  });

  describe.each(PLATFORMS)(
    'in the toggle model on $name',
    ({ platform, command, other }) => {
      beforeEach(() => {
        vi.stubGlobal('navigator', { platform });
      });

      const toggleContext = (overrides: Partial<SelectionKeyContext> = {}) =>
        keyContext({ selectionModel: SelectionModel.Toggle, ...overrides });

      it('leaves plain and toggle-modifier moves to focus only', () => {
        const selection = createSelection(['a']);
        expect(
          selection.handleKey(keydown('ArrowDown'), 'b', toggleContext()),
        ).toBeUndefined();
        expect(
          selection.handleKey(keydown('ArrowDown', command), 'b', toggleContext()),
        ).toBeUndefined();
        expect(selection.anchorId).toBeNull();
      });

      it('extends a range from the anchor on Shift and a move', () => {
        const selection = createSelection();
        pick(selection, 'b', SelectMode.Replace, multiple());
        const next = move(
          selection,
          keydown('ArrowDown', { shiftKey: true }),
          'd',
          toggleContext({ currentId: 'b' }),
        );
        expect(next).toEqual(['b', 'c', 'd']);
        expect(selection.anchorId).toBe('b');
      });

      it('starts the Shift range at the item focus moves from when there is no anchor', () => {
        const selection = createSelection();
        expect(
          selection.handleKey(
            keydown('ArrowDown', { shiftKey: true }),
            'b',
            toggleContext({ currentId: 'a' }),
          ),
        ).toEqual(['a', 'b']);
      });

      it('lets the toggle modifier win over Shift on a move', () => {
        const selection = createSelection(['a']);
        expect(
          selection.handleKey(
            keydown('ArrowDown', { ...command, shiftKey: true }),
            'c',
            toggleContext(),
          ),
        ).toBeUndefined();
      });

      it('toggles the current item on plain Space and makes it the anchor', () => {
        const selection = createSelection(['a']);
        const next = move(
          selection,
          keydown(' '),
          null,
          toggleContext({ currentId: 'c' }),
        );
        expect(next).toEqual(['a', 'c']);
        expect(selection.anchorId).toBe('c');
        expect(
          move(selection, keydown(' '), null, toggleContext({ currentId: 'c' })),
        ).toEqual(['a']);
      });

      it('toggles on Space with the toggle modifier or the modifier of the other platform', () => {
        const selection = createSelection();
        expect(
          selection.handleKey(keydown(' ', command), null, toggleContext()),
        ).toEqual(['a']);
        expect(selection.handleKey(keydown(' ', other), null, toggleContext())).toEqual(
          ['a'],
        );
      });

      it('toggles instead of selecting a range on the toggle modifier with Shift and Space', () => {
        const selection = createSelection();
        pick(selection, 'b', SelectMode.Replace, multiple());
        const next = selection.handleKey(
          keydown(' ', { ...command, shiftKey: true }),
          null,
          toggleContext({ currentId: 'd' }),
        );
        expect(next).toEqual(['b', 'd']);
      });

      it('selects the range from the anchor to the current item on Shift+Space', () => {
        const selection = createSelection();
        pick(selection, 'b', SelectMode.Replace, multiple());
        const next = selection.handleKey(
          keydown(' ', { shiftKey: true }),
          null,
          toggleContext({ currentId: 'd' }),
        );
        expect(next).toEqual(['b', 'c', 'd']);
        expect(selection.anchorId).toBe('b');
      });

      it('selects just the current item on Shift+Space when there is no anchor', () => {
        const selection = createSelection();
        const next = selection.handleKey(
          keydown(' ', { shiftKey: true }),
          null,
          toggleContext({ currentId: 'c' }),
        );
        expect(next).toEqual(['c']);
        expect(selection.anchorId).toBe('c');
      });

      it('does not handle Space with Alt or without a current item, nor select all', () => {
        const selection = createSelection();
        expect(
          selection.handleKey(keydown(' ', { altKey: true }), null, toggleContext()),
        ).toBeUndefined();
        expect(
          selection.handleKey(keydown(' '), null, toggleContext({ currentId: null })),
        ).toBeUndefined();
        expect(
          selection.handleKey(keydown('a', command), null, toggleContext()),
        ).toBeUndefined();
      });

      it('does not toggle a disabled current item', () => {
        const selection = createSelection(['a']);
        const context = toggleContext({ currentId: 'b', disabled: new Set(['b']) });
        expect(selection.handleKey(keydown(' '), null, context)).toEqual(['a']);
      });

      it('does nothing for single and none selection', () => {
        const selection = createSelection();
        for (const mode of [KeynavSelection.Single, KeynavSelection.None]) {
          expect(
            selection.handleKey(keydown(' '), null, toggleContext({ selection: mode })),
          ).toBeUndefined();
        }
      });
    },
  );

  it('does not handle other keys', () => {
    const selection = createSelection(['a']);
    expect(selection.handleKey(keydown('x'), null, keyContext())).toBeUndefined();
    expect(selection.handleKey(keydown('a'), null, keyContext())).toBeUndefined();
    expect(selection.handleKey(keydown(' '), null, keyContext())).toBeUndefined();
    expect(
      selection.handleKey(keydown('Enter', { shiftKey: true }), null, keyContext()),
    ).toBeUndefined();
  });

  describe.each(PLATFORMS)('on $name', ({ platform, command, other }) => {
    beforeEach(() => {
      vi.stubGlobal('navigator', { platform });
    });

    it('replaces the selection with the target on a plain move and makes it the anchor', () => {
      const selection = createSelection(['a', 'b']);
      expect(selection.handleKey(keydown('ArrowDown'), 'c', keyContext())).toEqual([
        'c',
      ]);
      expect(selection.anchorId).toBe('c');
    });

    it('extends a range from the anchor with Shift: a, b then a, b, c', () => {
      const selection = createSelection();
      pick(selection, 'a', SelectMode.Replace, multiple());
      expect(
        move(selection, keydown('ArrowDown', { shiftKey: true }), 'b', keyContext()),
      ).toEqual(['a', 'b']);
      expect(
        move(
          selection,
          keydown('ArrowDown', { shiftKey: true }),
          'c',
          keyContext({ currentId: 'b' }),
        ),
      ).toEqual(['a', 'b', 'c']);
      expect(selection.anchorId).toBe('a');
    });

    it('shrinks the range when Shift moves back toward the anchor', () => {
      const selection = createSelection();
      pick(selection, 'b', SelectMode.Replace, multiple());
      move(
        selection,
        keydown('ArrowDown', { shiftKey: true }),
        'd',
        keyContext({ currentId: 'b' }),
      );
      expect(
        move(
          selection,
          keydown('ArrowUp', { shiftKey: true }),
          'c',
          keyContext({ currentId: 'd' }),
        ),
      ).toEqual(['b', 'c']);
    });

    it('starts the range at the item focus moves from when there is no anchor', () => {
      const selection = createSelection(['a']);
      const next = move(
        selection,
        keydown('ArrowDown', { shiftKey: true }),
        'b',
        keyContext({ currentId: 'a' }),
      );
      expect(next).toEqual(['a', 'b']);
      expect(selection.anchorId).toBe('a');
    });

    it('starts the range at the item focus moves from when the anchor left the list', () => {
      const selection = createSelection();
      pick(selection, 'e', SelectMode.Replace, multiple());
      const shorter = keyContext({ ids: ['a', 'b', 'c', 'd'], currentId: 'b' });
      expect(
        move(selection, keydown('ArrowDown', { shiftKey: true }), 'c', shorter),
      ).toEqual(['b', 'c']);
    });

    it('selects only the target for Shift when there is no anchor and no origin', () => {
      const selection = createSelection();
      expect(
        selection.handleKey(
          keydown('ArrowDown', { shiftKey: true }),
          'c',
          keyContext({ currentId: null }),
        ),
      ).toEqual(['c']);
    });

    it('skips disabled ids in a Shift range', () => {
      const context = keyContext({ disabled: new Set(['b']) });
      const selection = createSelection();
      pick(selection, 'a', SelectMode.Replace, context);
      expect(
        selection.handleKey(keydown('ArrowDown', { shiftKey: true }), 'c', context),
      ).toEqual(['a', 'c']);
    });

    it('keeps the selection and the anchor on a move with the toggle modifier', () => {
      const selection = createSelection();
      pick(selection, 'a', SelectMode.Replace, multiple());
      move(selection, keydown('ArrowDown', { shiftKey: true }), 'b', keyContext());
      const next = selection.handleKey(
        keydown('ArrowDown', { ...command }),
        'd',
        keyContext({ currentId: 'b' }),
      );
      expect(next).toEqual(['a', 'b']);
      expect(selection.anchorId).toBe('a');
    });

    it('lets the toggle modifier win over Shift on a move', () => {
      const selection = createSelection(['a']);
      expect(
        selection.handleKey(
          keydown('ArrowDown', { ...command, shiftKey: true }),
          'c',
          keyContext(),
        ),
      ).toEqual(['a']);
    });

    it('treats the modifier of the other platform as a plain move', () => {
      const selection = createSelection(['a']);
      expect(
        selection.handleKey(keydown('ArrowDown', { ...other }), 'c', keyContext()),
      ).toEqual(['c']);
    });

    it('replaces the selection again after a range with a plain move', () => {
      const selection = createSelection();
      pick(selection, 'a', SelectMode.Replace, multiple());
      move(selection, keydown('ArrowDown', { shiftKey: true }), 'c', keyContext());
      expect(
        move(selection, keydown('ArrowDown'), 'd', keyContext({ currentId: 'c' })),
      ).toEqual(['d']);
    });

    it('selects all enabled ids with the select-all key and keeps the anchor', () => {
      const context = keyContext({ disabled: new Set(['c']) });
      const selection = createSelection();
      pick(selection, 'b', SelectMode.Replace, context);
      expect(selection.handleKey(keydown('a', { ...command }), null, context)).toEqual([
        'a',
        'b',
        'd',
        'e',
      ]);
      expect(selection.anchorId).toBe('b');
    });

    it('is handled even when everything is already selected', () => {
      const selection = createSelection(IDS);
      expect(
        selection.handleKey(keydown('a', { ...command }), null, keyContext()),
      ).toEqual(IDS);
    });

    it('does not select all for the other platform modifier, Shift or Alt', () => {
      const selection = createSelection();
      for (const init of [
        other,
        { ...command, shiftKey: true },
        { ...command, altKey: true },
        {},
      ]) {
        expect(
          selection.handleKey(keydown('a', init), null, keyContext()),
        ).toBeUndefined();
      }
    });

    it('toggles the current item on in space with the toggle modifier and makes it the anchor', () => {
      const selection = createSelection(['a', 'b']);
      const next = selection.handleKey(
        keydown(' ', { ...command }),
        null,
        keyContext({ currentId: 'd' }),
      );
      expect(next).toEqual(['a', 'b', 'd']);
      expect(selection.anchorId).toBe('d');
    });

    it('toggles the current item off when it is selected', () => {
      const selection = createSelection(['a', 'b']);
      expect(
        selection.handleKey(
          keydown(' ', { shiftKey: true }),
          null,
          keyContext({ currentId: 'b' }),
        ),
      ).toEqual(['a']);
      expect(selection.anchorId).toBe('b');
    });

    it('does not toggle on plain Space, the other modifier or Alt, or without a current item', () => {
      const selection = createSelection();
      for (const init of [{}, other, { ...command, altKey: true }]) {
        expect(
          selection.handleKey(keydown(' ', init), null, keyContext()),
        ).toBeUndefined();
      }
      expect(
        selection.handleKey(
          keydown(' ', { shiftKey: true }),
          null,
          keyContext({ currentId: null }),
        ),
      ).toBeUndefined();
    });

    it('does not toggle a disabled current item', () => {
      const selection = createSelection(['a']);
      const context = keyContext({ currentId: 'b', disabled: new Set(['b']) });
      expect(
        selection.handleKey(keydown(' ', { shiftKey: true }), null, context),
      ).toEqual(['a']);
    });

    it('does not change the selection until the proposal is set', () => {
      const selection = createSelection(['a']);
      selection.handleKey(keydown('ArrowDown'), 'c', keyContext());
      expect(selection.selectedIds).toEqual(['a']);
    });
  });
});
