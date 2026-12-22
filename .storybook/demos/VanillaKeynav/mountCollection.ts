import { createKeynav } from '@core/createKeynav';
import type { Keynav } from '@core/createKeynav';
import { KeynavLayout, KeynavSelection } from '@core/enums';
import { SelectMode } from '@core/enums';
import { isRangeModifier, isToggleModifier } from '@keys/selectionKeys';
import { createSelection } from '@selection';
import { getSpatialTargetId } from '@spatial';
import { createTypeahead } from '@typeahead';
import { ITEM_ID_ATTRIBUTE, VANILLA_BADGE_ATTRIBUTE, VANILLA_CLASS } from './constants';
import type { VanillaActions, VanillaItem, VanillaReadout, VanillaTile } from './types';
import {
  createElement,
  createReadout,
  formatReadout,
  getListClass,
  joinIds,
} from './utils';

/** How a vanilla collection is laid out and what it shows under it. */
export interface CollectionSetup {
  label: string;
  items: readonly VanillaItem[];
  tiles?: readonly VanillaTile[];
  layout: KeynavLayout;
  columns?: number;
  wrap?: boolean;
  rtl?: boolean;
  typeahead?: boolean;
  selection?: KeynavSelection;
  disabledIds?: readonly string[];
  focusedReadout: VanillaReadout;
  selectedReadout?: VanillaReadout;
  actions?: VanillaActions;
  /** Adds typeahead and selection code, which the core leaves out until they are passed. */
  withTypeahead?: boolean;
  withSelection?: boolean;
}

/** A mounted vanilla collection: its controller and the elements the demo updates. */
export interface MountedCollection {
  keynav: Keynav;
  container: HTMLElement;
  root: HTMLElement;
  items: Map<string, HTMLElement>;
  focusedOutput: HTMLOutputElement;
  selectedOutput: HTMLOutputElement | null;
  cleanups: (() => void)[];
}

/** How a click changes the selection: toggle modifier, Shift, or a plain click. */
export function getClickMode(event: MouseEvent): SelectMode {
  if (isToggleModifier(event)) return SelectMode.Toggle;
  return isRangeModifier(event) ? SelectMode.Range : SelectMode.Replace;
}

/**
 * Builds a collection with plain DOM APIs and wires it to one `createKeynav` controller from
 * `@wrenkit/keynav/core`: the container gets the key listener, each item is registered, and the
 * roving tab index, `data-focused` and `aria-selected` are written again whenever the
 * controller reports a change. Nothing here uses `useKeynav`.
 */
export function mountCollection(
  host: HTMLElement,
  setup: CollectionSetup,
): MountedCollection {
  const {
    label,
    layout,
    columns,
    wrap,
    rtl,
    selection = KeynavSelection.None,
    focusedReadout,
    selectedReadout,
    actions = {},
  } = setup;
  const masonry = layout === KeynavLayout.Spatial;
  const entries: readonly (VanillaItem | VanillaTile)[] = masonry
    ? (setup.tiles ?? [])
    : setup.items;
  const selectable = selection !== KeynavSelection.None;

  const keynav = createKeynav({
    ids: entries.map(({ id }) => id),
    layout,
    columns: masonry ? undefined : columns,
    wrap,
    rtl,
    selection,
    disabledIds: setup.disabledIds,
    typeahead: setup.typeahead,
    spatialHandler: masonry ? getSpatialTargetId : undefined,
    typeaheadHandler: setup.withTypeahead === false ? undefined : createTypeahead,
    selectionHandler: selectable ? createSelection : undefined,
    onFocusedIdChange: (id) => actions.onFocusedIdChange?.(id),
    onSelectedIdsChange: (ids) => actions.onSelectedIdsChange?.(ids),
    onActivate: (id) => actions.onActivate?.(id),
  });

  const root = createElement('div', VANILLA_CLASS.root);
  root.setAttribute(VANILLA_BADGE_ATTRIBUTE, '');
  const items = new Map<string, HTMLElement>();
  const cleanups: (() => void)[] = [];

  const isGrid = layout === KeynavLayout.Grid;
  const container = createElement(
    'div',
    masonry
      ? VANILLA_CLASS.masonry
      : isGrid
        ? VANILLA_CLASS.grid
        : getListClass(layout),
  );
  container.setAttribute('aria-label', label);
  container.setAttribute('dir', rtl ? 'rtl' : 'ltr');
  if (isGrid) {
    container.setAttribute('role', 'grid');
  } else {
    container.setAttribute('role', selectable ? 'listbox' : 'toolbar');
    if (!masonry) {
      container.setAttribute(
        'aria-orientation',
        layout === KeynavLayout.Horizontal ? 'horizontal' : 'vertical',
      );
    }
  }
  if (selection === KeynavSelection.Multiple) {
    container.setAttribute('aria-multiselectable', 'true');
  }
  keynav.setContainer(container);

  const makeItem = (entry: VanillaItem | VanillaTile): HTMLElement => {
    const tile = masonry;
    const item = createElement(
      isGrid ? 'div' : 'button',
      tile ? VANILLA_CLASS.tile : VANILLA_CLASS.item,
      entry.label,
    );
    if (!isGrid) (item as HTMLButtonElement).type = 'button';
    if (isGrid) item.setAttribute('role', 'gridcell');
    else if (selectable) item.setAttribute('role', 'option');
    item.setAttribute(ITEM_ID_ATTRIBUTE, entry.id);
    if (tile && 'height' in entry) item.style.height = `${entry.height}px`;
    cleanups.push(keynav.register(entry.id, item));
    item.addEventListener('focus', () => {
      if (keynav.focusedId !== entry.id) keynav.setFocusedId(entry.id);
    });
    item.addEventListener('click', (event) => {
      if (selectable) keynav.select(entry.id, getClickMode(event as MouseEvent));
      keynav.setFocusedId(entry.id);
      actions.onActivate && !selectable ? actions.onActivate(entry.id) : undefined;
    });
    items.set(entry.id, item);
    return item;
  };

  if (isGrid && columns) {
    for (let start = 0; start < entries.length; start += columns) {
      const row = createElement('div', VANILLA_CLASS.row);
      row.setAttribute('role', 'row');
      entries
        .slice(start, start + columns)
        .forEach((entry) => row.append(makeItem(entry)));
      container.append(row);
    }
  } else {
    entries.forEach((entry) => container.append(makeItem(entry)));
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (keynav.handleKeyDown(event)) event.preventDefault();
  };
  container.addEventListener('keydown', onKeyDown);

  const focusedOutput = createReadout(VANILLA_CLASS.readout);
  const selectedOutput =
    selectable && selectedReadout ? createReadout(VANILLA_CLASS.readout) : null;

  const sync = () => {
    items.forEach((element, id) => {
      element.tabIndex = keynav.getTabIndex(id);
      element.toggleAttribute('data-focused', keynav.focusedId === id);
      if (selectable) {
        element.setAttribute('aria-selected', String(keynav.selectedIds.includes(id)));
      }
      const indices = keynav.getAriaIndices(id);
      if (indices) {
        element.setAttribute('aria-rowindex', String(indices['aria-rowindex']));
        element.setAttribute('aria-colindex', String(indices['aria-colindex']));
      }
      const disabled = setup.disabledIds?.includes(id) ?? false;
      if (disabled) element.setAttribute('aria-disabled', 'true');
      else element.removeAttribute('aria-disabled');
    });
    focusedOutput.textContent = formatReadout(focusedReadout, keynav.focusedId);
    if (selectedOutput && selectedReadout) {
      selectedOutput.textContent = formatReadout(
        selectedReadout,
        joinIds(keynav.selectedIds),
      );
    }
  };
  cleanups.push(keynav.subscribe(sync));
  sync();

  root.append(container, focusedOutput);
  if (selectedOutput) root.append(selectedOutput);
  host.append(root);

  return { keynav, container, root, items, focusedOutput, selectedOutput, cleanups };
}

/** Removes a mounted collection: listeners registered through the controller and the DOM. */
export function unmountCollection({ keynav, root, cleanups }: MountedCollection): void {
  cleanups.forEach((cleanup) => cleanup());
  keynav.destroy();
  root.remove();
}
