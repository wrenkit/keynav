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
