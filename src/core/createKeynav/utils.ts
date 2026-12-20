import { KeynavLayout, KeynavSelection } from '../enums';
import { parseColumns } from '../layouts';
import { KEYNAV_DEFAULTS } from './constants';
import type {
  CreateKeynavOptions,
  KeynavTypeahead,
  ResolvedKeynavOptions,
} from './types';

/**
 * Turns the `typeahead` option into settings: `undefined` and `true` give the defaults,
 * `false` turns typeahead off, and an object turns it on with its own timeout.
 */
export function resolveTypeahead(
  typeahead: CreateKeynavOptions['typeahead'],
): KeynavTypeahead {
  if (typeahead === undefined || typeahead === true) {
    return { ...KEYNAV_DEFAULTS.typeahead };
  }
  if (typeahead === false) {
    return { ...KEYNAV_DEFAULTS.typeahead, enabled: false };
  }
  return {
    enabled: true,
    timeoutMs: typeahead.timeoutMs ?? KEYNAV_DEFAULTS.typeahead.timeoutMs,
  };
}

/** Applies the defaults to every option the caller left out. */
export function resolveOptions(options: CreateKeynavOptions): ResolvedKeynavOptions {
  const selection = options.selection ?? KEYNAV_DEFAULTS.selection;
  return {
    ...options,
    layout: options.layout ?? KEYNAV_DEFAULTS.layout,
    wrap: options.wrap ?? KEYNAV_DEFAULTS.wrap,
    selection,
    selectionFollowsFocus:
      options.selectionFollowsFocus ?? selection === KeynavSelection.Single,
    typeahead: resolveTypeahead(options.typeahead),
  };
}

/** The first id that is not disabled, or `null` when there is none. */
export function findFirstEnabledId(
  ids: readonly string[],
  disabled: ReadonlySet<string>,
): string | null {
  return ids.find((id) => !disabled.has(id)) ?? null;
}

/**
 * The enabled id closest to `index`, checking `index` first and then alternating one step
 * forward and one step back, so the next item wins over the previous one at equal distance.
 * Returns `null` when no id is enabled.
 */
export function findNearestEnabledId(
  ids: readonly string[],
  index: number,
  disabled: ReadonlySet<string>,
): string | null {
  for (let distance = 0; distance < ids.length; distance += 1) {
    for (const candidate of [index + distance, index - distance]) {
      const id = ids[candidate];
      if (id !== undefined && !disabled.has(id)) return id;
    }
  }
  return null;
}

/**
 * The focused id after the ids or the disabled ids change. A focused id that is still present
 * and enabled stays. Otherwise focus goes to the nearest enabled id around the old position.
 */
export function reconcileFocusedId(
  focusedId: string | null,
  previousIds: readonly string[],
  nextIds: readonly string[],
  disabled: ReadonlySet<string>,
): string | null {
  if (focusedId === null) return null;
  const nextIndex = nextIds.indexOf(focusedId);
  if (nextIndex !== -1) {
    return disabled.has(focusedId)
      ? findNearestEnabledId(nextIds, nextIndex, disabled)
      : focusedId;
  }
  const previousIndex = Math.max(previousIds.indexOf(focusedId), 0);
  const start = Math.min(previousIndex, nextIds.length - 1);
  return findNearestEnabledId(nextIds, start, disabled);
}

/** Whether `id` is one of `ids` and not disabled. */
export function isFocusableId(
  id: string,
  ids: readonly string[],
  disabled: ReadonlySet<string>,
): boolean {
  return ids.includes(id) && !disabled.has(id);
}

/**
 * The id that gets tab index 0: the focused id when it is present and enabled, otherwise the
 * first enabled id. `null` when no id is enabled.
 */
export function getTabStopId(
  focusedId: string | null,
  ids: readonly string[],
  disabled: ReadonlySet<string>,
): string | null {
  if (focusedId !== null && isFocusableId(focusedId, ids, disabled)) {
    return focusedId;
  }
  return findFirstEnabledId(ids, disabled);
}

/**
 * Whether the layout reads boxes that change with the container size, so the container is worth
 * observing: the spatial layout when a spatial handler is set, and a grid whose `columns` are
 * not a whole number of at least 1 and so are inferred from the boxes. Lists and fixed grids only read boxes for the Page keys,
 * and measure those on the key press.
 */
export function needsGeometry({
  layout,
  columns,
  spatialHandler,
}: ResolvedKeynavOptions): boolean {
  if (layout === KeynavLayout.Spatial) return spatialHandler !== undefined;
  return layout === KeynavLayout.Grid && parseColumns(columns) === null;
}

/**
 * The layout whose rules handle a key press. It is the `layout` option, except that the spatial
 * layout needs boxes to compare: until `hasGeometry` says some item has a layout (first paint,
 * before CSS applies), it behaves as a grid when `columns` is a whole number of at least 1, and
 * as a vertical list otherwise. Without a spatial handler it always behaves that way. `hasGeometry`
 * is only called for the spatial layout with a handler.
 */
export function getEffectiveLayout(
  { layout, columns, spatialHandler }: ResolvedKeynavOptions,
  hasGeometry: () => boolean,
): KeynavLayout {
  if (layout !== KeynavLayout.Spatial) return layout;
  if (spatialHandler !== undefined && hasGeometry()) return layout;
  return parseColumns(columns) === null ? KeynavLayout.Vertical : KeynavLayout.Grid;
}
