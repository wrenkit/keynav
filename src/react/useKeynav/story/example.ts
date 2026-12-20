export const useKeynavListExample = `import { useKeynav } from '@wrenkit/keynav';

export function Menu({ items, label }: { items: { id: string; label: string }[]; label: string }) {
  const { containerProps, getItemProps } = useKeynav({ ids: items.map((item) => item.id) });

  return (
    <div role='toolbar' aria-label={label} {...containerProps}>
      {items.map((item) => (
        <button key={item.id} type='button' {...getItemProps(item.id)}>
          {item.label}
        </button>
      ))}
    </div>
  );
}
`;

export const useKeynavGridExample = `import { KeynavLayout, useKeynav } from '@wrenkit/keynav';

const { containerProps, getItemProps } = useKeynav({
  ids,
  layout: KeynavLayout.Grid,
  columns: 4,
});

// Spread containerProps on the role='grid' element and getItemProps(id) on each gridcell.
// In the grid layout getItemProps also returns aria-rowindex and aria-colindex.
`;

export const useKeynavSpatialExample = `import { KeynavLayout, useKeynav } from '@wrenkit/keynav';
import { getSpatialTargetId } from '@wrenkit/keynav/spatial';

const { containerProps, getItemProps } = useKeynav({
  ids: tiles.map((tile) => tile.id),
  layout: KeynavLayout.Spatial,
  spatialHandler: getSpatialTargetId,
  wrap: true,
});

// Spread containerProps on the container and getItemProps(id) on each tile. The arrow keys move
// to the nearest tile on screen in that direction; Home and End follow document order.
`;

export const useKeynavTypeaheadCoreExample = `import { createKeynav } from '@wrenkit/keynav/core';
import { createTypeahead } from '@wrenkit/keynav/typeahead';

// Typeahead is its own entry. useKeynav from '@wrenkit/keynav' passes it for you; with
// createKeynav you opt in by passing the handler.
const keynav = createKeynav({
  ids,
  typeaheadHandler: createTypeahead,
  typeahead: { timeoutMs: 800 },
  getItemText: (id) => labels[id],
});
`;

export const useKeynavKeysExample = `import {
  isActivationKey,
  isMenuKey,
  isRenameKey,
  isSelectAllKey,
  isToggleModifier,
  isRangeModifier,
} from '@wrenkit/keynav/keys';

// The same definitions the library uses, for the handlers you write on an item.
function onItemKeyDown(event: React.KeyboardEvent<HTMLElement>, id: string) {
  if (isActivationKey(event)) open(id); // Enter, including the numeric keypad
  else if (isRenameKey(event)) rename(id); // F2
  else if (isMenuKey(event)) openMenu(id); // ContextMenu or Shift+F10
  else if (isSelectAllKey(event)) selectAll(); // Cmd+A on macOS, Ctrl+A elsewhere
}

function onItemClick(event: React.MouseEvent<HTMLElement>, id: string) {
  if (isRangeModifier(event)) selectRangeTo(id); // Shift+click
  else if (isToggleModifier(event)) toggle(id); // Cmd+click on macOS, Ctrl+click elsewhere
  else select(id);
}
`;

export const useKeynavControlledExample = `const [focusedId, setFocusedId] = useState<string | null>(null);

const { containerProps, getItemProps } = useKeynav({
  ids,
  focusedId,
  onFocusedIdChange: setFocusedId,
});
`;

export const useKeynavCoreExample = `import { createKeynav, KeynavLayout } from '@wrenkit/keynav/core';

// The core needs no React: register elements, then forward key presses.
const keynav = createKeynav({ ids, layout: KeynavLayout.Vertical });
keynav.setContainer(container);
const unregister = keynav.register('inbox', inboxElement);
container.addEventListener('keydown', (event) => keynav.handleKeyDown(event));
`;

export const useKeynavSelectionExample = `import { KeynavSelection, SelectionModel, useKeynav } from '@wrenkit/keynav';

export function Mailboxes({ items, label }: { items: { id: string; label: string }[]; label: string }) {
  const { containerProps, getItemProps } = useKeynav({
    ids: items.map((item) => item.id),
    selection: KeynavSelection.Multiple,
    // The checkbox model: arrows move focus, Space toggles. Leave it out for the desktop model.
    selectionModel: SelectionModel.Toggle,
    defaultSelectedIds: [],
    onSelectedIdsChange: (ids) => console.log(ids),
  });

  return (
    <div role='listbox' aria-multiselectable aria-label={label} {...containerProps}>
      {items.map((item) => (
        <button
          key={item.id}
          type='button'
          role='option'
          // getItemProps carries onClick: click selects, Cmd or Ctrl click toggles, Shift click
          // selects a range. Call your own handler from a wrapper if you need to.
          {...getItemProps(item.id)}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
`;

export const useKeynavSelectionCoreExample = `import { createKeynav, KeynavSelection } from '@wrenkit/keynav/core';
import { createSelection } from '@wrenkit/keynav/selection';

// Selection is its own entry. useKeynav from '@wrenkit/keynav' passes it for you; with
// createKeynav you opt in by passing the handler.
const keynav = createKeynav({
  ids,
  selection: KeynavSelection.Multiple,
  selectionHandler: createSelection,
  defaultSelectedIds: [],
});
`;
