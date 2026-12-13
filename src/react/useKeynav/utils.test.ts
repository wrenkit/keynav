import { describe, expect, it } from 'vitest';
import { KeynavLayout } from '@core/enums';
import { createSelection } from '@core/selection';
import { createTypeahead } from '@core/typeahead';
import {
  areCoreOptionsEqual,
  getInitialFocusedId,
  isFocusControlled,
  toCoreOptions,
  toOptionsPatch,
} from './utils';

const IDS = ['a', 'b'];

describe('isFocusControlled', () => {
  it('is true when focusedId is set, including to null', () => {
    expect(isFocusControlled({ ids: IDS, focusedId: 'a' })).toBe(true);
    expect(isFocusControlled({ ids: IDS, focusedId: null })).toBe(true);
  });

  it('is false when focusedId is left out', () => {
    expect(isFocusControlled({ ids: IDS })).toBe(false);
    expect(isFocusControlled({ ids: IDS, defaultFocusedId: 'a' })).toBe(false);
  });
});

describe('getInitialFocusedId', () => {
  it('uses focusedId when controlled, over defaultFocusedId', () => {
    expect(
      getInitialFocusedId({ ids: IDS, focusedId: 'a', defaultFocusedId: 'b' }),
    ).toBe('a');
    expect(
      getInitialFocusedId({ ids: IDS, focusedId: null, defaultFocusedId: 'b' }),
    ).toBeNull();
  });

  it('uses defaultFocusedId when uncontrolled, or null', () => {
    expect(getInitialFocusedId({ ids: IDS, defaultFocusedId: 'b' })).toBe('b');
    expect(getInitialFocusedId({ ids: IDS })).toBeNull();
  });
});

describe('toCoreOptions', () => {
  it('drops the focus options the hook owns and keeps the rest', () => {
    const getItemText = (id: string) => id;
    expect(
      toCoreOptions({
        ids: IDS,
        layout: KeynavLayout.Grid,
        columns: 2,
        focusedId: 'a',
        defaultFocusedId: 'b',
        onFocusedIdChange: () => {},
        getItemText,
      }),
    ).toEqual({
      ids: IDS,
      layout: KeynavLayout.Grid,
      columns: 2,
      getItemText,
      typeaheadHandler: createTypeahead,
      selectionHandler: createSelection,
    });
  });

  it('adds createTypeahead as the typeaheadHandler when none is passed', () => {
    expect(toCoreOptions({ ids: IDS }).typeaheadHandler).toBe(createTypeahead);
    expect(
      toCoreOptions({ ids: IDS, typeaheadHandler: undefined }).typeaheadHandler,
    ).toBe(createTypeahead);
  });

  it('keeps a typeaheadHandler that is passed', () => {
    const typeaheadHandler = () => createTypeahead();
    expect(toCoreOptions({ ids: IDS, typeaheadHandler }).typeaheadHandler).toBe(
      typeaheadHandler,
    );
  });

  it('adds createSelection as the selectionHandler when none is passed', () => {
    expect(toCoreOptions({ ids: IDS }).selectionHandler).toBe(createSelection);
    expect(
      toCoreOptions({ ids: IDS, selectionHandler: undefined }).selectionHandler,
    ).toBe(createSelection);
  });

  it('keeps a selectionHandler that is passed', () => {
    const selectionHandler = (ids: readonly string[]) => createSelection(ids);
    expect(toCoreOptions({ ids: IDS, selectionHandler }).selectionHandler).toBe(
      selectionHandler,
    );
  });

  it('leaves typeahead false alone, so it can still turn typeahead off', () => {
    expect(toCoreOptions({ ids: IDS, typeahead: false }).typeahead).toBe(false);
  });
});

describe('areCoreOptionsEqual', () => {
  it('compares id lists by content', () => {
    expect(areCoreOptionsEqual({ ids: ['a', 'b'] }, { ids: ['a', 'b'] })).toBe(true);
    expect(areCoreOptionsEqual({ ids: ['a', 'b'] }, { ids: ['b', 'a'] })).toBe(false);
    expect(areCoreOptionsEqual({ ids: ['a'] }, { ids: ['a', 'b'] })).toBe(false);
  });

  it('compares disabled ids by content and treats a missing list as different', () => {
    expect(
      areCoreOptionsEqual(
        { ids: IDS, disabledIds: ['a'] },
        { ids: IDS, disabledIds: ['a'] },
      ),
    ).toBe(true);
    expect(areCoreOptionsEqual({ ids: IDS, disabledIds: ['a'] }, { ids: IDS })).toBe(
      false,
    );
  });

  it('compares plain values and plain objects shallowly', () => {
    expect(
      areCoreOptionsEqual({ ids: IDS, wrap: true }, { ids: IDS, wrap: true }),
    ).toBe(true);
    expect(
      areCoreOptionsEqual({ ids: IDS, wrap: true }, { ids: IDS, wrap: false }),
    ).toBe(false);
    expect(areCoreOptionsEqual({ ids: IDS, columns: 3 }, { ids: IDS })).toBe(false);
    expect(
      areCoreOptionsEqual(
        { ids: IDS, typeahead: { timeoutMs: 300 } },
        { ids: IDS, typeahead: { timeoutMs: 300 } },
      ),
    ).toBe(true);
    expect(
      areCoreOptionsEqual(
        { ids: IDS, typeahead: { timeoutMs: 300 } },
        { ids: IDS, typeahead: { timeoutMs: 400 } },
      ),
    ).toBe(false);
  });

  it('ignores callback identity, since a new inline function each render changes nothing', () => {
    expect(
      areCoreOptionsEqual(
        { ids: IDS, getItemText: (id) => id },
        { ids: IDS, getItemText: (id) => id.toUpperCase() },
      ),
    ).toBe(true);
  });
});

describe('toOptionsPatch', () => {
  it('sends options that are no longer passed as undefined', () => {
    expect(
      toOptionsPatch({ ids: IDS, wrap: true, columns: 3 }, { ids: ['a'], columns: 2 }),
    ).toEqual({ ids: ['a'], columns: 2, wrap: undefined });
    expect(
      Object.keys(toOptionsPatch({ ids: IDS, wrap: true }, { ids: IDS })),
    ).toContain('wrap');
  });

  it('passes the next options through when nothing was removed', () => {
    const next = { ids: IDS, layout: KeynavLayout.Horizontal };
    expect(toOptionsPatch({ ids: IDS }, next)).toEqual(next);
  });
});
