import { describe, expect, it, vi } from 'vitest';
import { KeynavLayout, KeynavSelection } from '../enums';
import { KEYNAV_DEFAULTS } from './constants';
import type { CreateKeynavOptions, KeynavSpatialHandler } from './types';
import {
  findNearestEnabledId,
  getEffectiveLayout,
  getTabStopId,
  needsGeometry,
  reconcileFocusedId,
  resolveOptions,
  resolveTypeahead,
} from './utils';

const none = new Set<string>();

/** A stand-in for the handler of `@wrenkit/keynav/spatial`. */
const spatialHandler: KeynavSpatialHandler = () => null;

describe('resolveTypeahead', () => {
  it('uses the defaults for undefined and true', () => {
    expect(resolveTypeahead(undefined)).toEqual({ enabled: true, timeoutMs: 500 });
    expect(resolveTypeahead(true)).toEqual({ enabled: true, timeoutMs: 500 });
  });

  it('turns typeahead off for false', () => {
    expect(resolveTypeahead(false).enabled).toBe(false);
  });

  it('turns typeahead on with a custom or default timeout for an object', () => {
    expect(resolveTypeahead({ timeoutMs: 800 })).toEqual({
      enabled: true,
      timeoutMs: 800,
    });
    expect(resolveTypeahead({})).toEqual({ enabled: true, timeoutMs: 500 });
  });

  it('does not share the defaults object', () => {
    resolveTypeahead(undefined).timeoutMs = 1;
    expect(KEYNAV_DEFAULTS.typeahead.timeoutMs).toBe(500);
  });
});

describe('resolveOptions', () => {
  it('applies the documented defaults', () => {
    const resolved = resolveOptions({ ids: ['a'] });
    expect(resolved.layout).toBe(KeynavLayout.Vertical);
    expect(resolved.wrap).toBe(false);
    expect(resolved.selection).toBe(KeynavSelection.None);
    expect(resolved.typeahead).toEqual({ enabled: true, timeoutMs: 500 });
  });

  it('keeps values the caller passed', () => {
    const resolved = resolveOptions({
      ids: ['a'],
      layout: KeynavLayout.Grid,
      wrap: true,
      selection: KeynavSelection.Multiple,
      typeahead: false,
      columns: 3,
    });
    expect(resolved.layout).toBe(KeynavLayout.Grid);
    expect(resolved.wrap).toBe(true);
    expect(resolved.selection).toBe(KeynavSelection.Multiple);
    expect(resolved.typeahead.enabled).toBe(false);
    expect(resolved.columns).toBe(3);
  });

  it('follows focus with selection only in single mode unless the caller says otherwise', () => {
    const follows = (options: Partial<CreateKeynavOptions>) =>
      resolveOptions({ ids: ['a'], ...options }).selectionFollowsFocus;
    expect(follows({})).toBe(false);
    expect(follows({ selection: KeynavSelection.None })).toBe(false);
    expect(follows({ selection: KeynavSelection.Single })).toBe(true);
    expect(follows({ selection: KeynavSelection.Multiple })).toBe(false);
    expect(
      follows({ selection: KeynavSelection.Single, selectionFollowsFocus: false }),
    ).toBe(false);
    expect(
      follows({ selection: KeynavSelection.Multiple, selectionFollowsFocus: true }),
    ).toBe(true);
  });
});

describe('findNearestEnabledId', () => {
  const ids = ['a', 'b', 'c', 'd', 'e'];

  it('returns the id at the index when it is enabled', () => {
    expect(findNearestEnabledId(ids, 2, none)).toBe('c');
  });

  it('prefers the next id over the previous one at equal distance', () => {
    expect(findNearestEnabledId(ids, 2, new Set(['c']))).toBe('d');
  });

  it('falls back to the previous side when the next side is disabled', () => {
    expect(findNearestEnabledId(ids, 2, new Set(['c', 'd', 'e']))).toBe('b');
  });

  it('returns null when every id is disabled or the list is empty', () => {
    expect(findNearestEnabledId(ids, 2, new Set(ids))).toBeNull();
    expect(findNearestEnabledId([], 0, none)).toBeNull();
  });
});

describe('reconcileFocusedId', () => {
  it('keeps a focused id that is still present and enabled', () => {
    expect(reconcileFocusedId('b', ['a', 'b'], ['b', 'c'], none)).toBe('b');
  });

  it('keeps null when nothing was focused', () => {
    expect(reconcileFocusedId(null, ['a'], ['b'], none)).toBeNull();
  });

  it('moves to the item that took the removed position', () => {
    expect(reconcileFocusedId('b', ['a', 'b', 'c'], ['a', 'c'], none)).toBe('c');
  });

  it('moves to the new last item when the removed item was last', () => {
    expect(reconcileFocusedId('c', ['a', 'b', 'c'], ['a', 'b'], none)).toBe('b');
  });

  it('moves away from a focused id that became disabled', () => {
    expect(
      reconcileFocusedId('b', ['a', 'b', 'c'], ['a', 'b', 'c'], new Set(['b'])),
    ).toBe('c');
  });

  it('returns null for an empty or all-disabled list', () => {
    expect(reconcileFocusedId('a', ['a'], [], none)).toBeNull();
    expect(reconcileFocusedId('a', ['a', 'b'], ['b'], new Set(['b']))).toBeNull();
  });
});

describe('getTabStopId', () => {
  it('is the focused id when it is present and enabled', () => {
    expect(getTabStopId('b', ['a', 'b'], none)).toBe('b');
  });

  it('is the first enabled id when the focused id is missing or disabled', () => {
    expect(getTabStopId(null, ['a', 'b'], new Set(['a']))).toBe('b');
    expect(getTabStopId('x', ['a', 'b'], none)).toBe('a');
    expect(getTabStopId('a', ['a', 'b'], new Set(['a']))).toBe('b');
  });

  it('is null when no id is enabled', () => {
    expect(getTabStopId(null, [], none)).toBeNull();
    expect(getTabStopId(null, ['a'], new Set(['a']))).toBeNull();
  });
});

describe('needsGeometry', () => {
  const resolve = (options: Parameters<typeof resolveOptions>[0]) =>
    resolveOptions(options);

  it('is false for the spatial layout without a spatial handler', () => {
    expect(needsGeometry(resolve({ ids: [], layout: KeynavLayout.Spatial }))).toBe(
      false,
    );
  });

  it('is true for the spatial layout with a handler, with or without columns', () => {
    expect(
      needsGeometry(resolve({ ids: [], layout: KeynavLayout.Spatial, spatialHandler })),
    ).toBe(true);
    expect(
      needsGeometry(
        resolve({ ids: [], layout: KeynavLayout.Spatial, spatialHandler, columns: 3 }),
      ),
    ).toBe(true);
  });

  it('is true for a grid whose columns are not set', () => {
    expect(needsGeometry(resolve({ ids: [], layout: KeynavLayout.Grid }))).toBe(true);
  });

  it.each([0, -1, 1.5, Number.NaN])(
    'is true for a grid whose columns (%s) are not a whole number of at least 1',
    (columns) => {
      expect(
        needsGeometry(resolve({ ids: [], layout: KeynavLayout.Grid, columns })),
      ).toBe(true);
    },
  );

  it('is false for a grid with a valid number of columns', () => {
    expect(
      needsGeometry(resolve({ ids: [], layout: KeynavLayout.Grid, columns: 3 })),
    ).toBe(false);
  });

  it('is false for the list layouts, and for the default layout', () => {
    expect(needsGeometry(resolve({ ids: [], layout: KeynavLayout.Vertical }))).toBe(
      false,
    );
    expect(needsGeometry(resolve({ ids: [], layout: KeynavLayout.Horizontal }))).toBe(
      false,
    );
    expect(needsGeometry(resolve({ ids: [] }))).toBe(false);
  });
});

describe('getEffectiveLayout', () => {
  const resolve = (options: Parameters<typeof resolveOptions>[0]) =>
    resolveOptions(options);
  const never = () => false;
  const always = () => true;

  it.each([KeynavLayout.Vertical, KeynavLayout.Horizontal, KeynavLayout.Grid])(
    'is %s itself, without asking for geometry',
    (layout) => {
      const asked = vi.fn(always);
      expect(getEffectiveLayout(resolve({ ids: [], layout }), asked)).toBe(layout);
      expect(asked).not.toHaveBeenCalled();
    },
  );

  it('is spatial once there is geometry', () => {
    expect(
      getEffectiveLayout(
        resolve({ ids: [], layout: KeynavLayout.Spatial, spatialHandler }),
        always,
      ),
    ).toBe(KeynavLayout.Spatial);
    expect(
      getEffectiveLayout(
        resolve({ ids: [], layout: KeynavLayout.Spatial, spatialHandler, columns: 3 }),
        always,
      ),
    ).toBe(KeynavLayout.Spatial);
  });

  it('is vertical while there is no geometry and no columns', () => {
    expect(
      getEffectiveLayout(
        resolve({ ids: [], layout: KeynavLayout.Spatial, spatialHandler }),
        never,
      ),
    ).toBe(KeynavLayout.Vertical);
  });

  it.each([0, -1, 1.5, Number.NaN])(
    'is vertical while there is no geometry and columns (%s) are not a whole number of at least 1',
    (columns) => {
      expect(
        getEffectiveLayout(
          resolve({ ids: [], layout: KeynavLayout.Spatial, spatialHandler, columns }),
          never,
        ),
      ).toBe(KeynavLayout.Vertical);
    },
  );

  it('falls back without a spatial handler, without asking for geometry', () => {
    const asked = vi.fn(always);
    expect(
      getEffectiveLayout(resolve({ ids: [], layout: KeynavLayout.Spatial }), asked),
    ).toBe(KeynavLayout.Vertical);
    expect(
      getEffectiveLayout(
        resolve({ ids: [], layout: KeynavLayout.Spatial, columns: 3 }),
        asked,
      ),
    ).toBe(KeynavLayout.Grid);
    expect(asked).not.toHaveBeenCalled();
  });

  it('is a grid while there is no geometry and columns are set', () => {
    expect(
      getEffectiveLayout(
        resolve({ ids: [], layout: KeynavLayout.Spatial, spatialHandler, columns: 3 }),
        never,
      ),
    ).toBe(KeynavLayout.Grid);
  });
});
