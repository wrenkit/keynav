export const createKeynavListExample = `import { createKeynav, KeynavLayout } from '@wrenkit/keynav/core';

const list = document.querySelector<HTMLElement>('[role="listbox"]')!;
const keynav = createKeynav({ ids, layout: KeynavLayout.Vertical });
keynav.setContainer(list);

for (const item of list.querySelectorAll<HTMLElement>('[role="option"]')) {
  keynav.register(item.dataset.id!, item);
  item.addEventListener('focus', () => keynav.setFocusedId(item.dataset.id!));
}

// One item is in the tab order at a time.
const syncTabIndexes = () => {
  for (const item of list.querySelectorAll<HTMLElement>('[role="option"]')) {
    item.tabIndex = keynav.getTabIndex(item.dataset.id!);
  }
};
keynav.subscribe(syncTabIndexes);
syncTabIndexes();

list.addEventListener('keydown', (event) => {
  if (keynav.handleKeyDown(event)) event.preventDefault();
});
`;

export const createKeynavSpatialExample = `import { createKeynav, KeynavLayout } from '@wrenkit/keynav/core';
import { getSpatialTargetId } from '@wrenkit/keynav/spatial';

const keynav = createKeynav({
  ids,
  layout: KeynavLayout.Spatial,
  spatialHandler: getSpatialTargetId,
  wrap: true,
});
`;

export const createKeynavSelectionExample = `import { createKeynav, KeynavSelection } from '@wrenkit/keynav/core';
import { createSelection } from '@wrenkit/keynav/selection';
import { createTypeahead } from '@wrenkit/keynav/typeahead';

// The core has no typeahead or selection until you pass the handlers.
const keynav = createKeynav({
  ids,
  selection: KeynavSelection.Multiple,
  selectionHandler: createSelection,
  typeaheadHandler: createTypeahead,
  onSelectedIdsChange: (selectedIds) => console.log(selectedIds),
});
`;
