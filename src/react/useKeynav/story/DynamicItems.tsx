import { useRef, useState } from 'react';
import { showcasesContent } from '@content/showcases';
import { useKeynav } from '../useKeynav';
import type { KeynavEvents } from './storyEvents';

const { dynamic, focusedReadout } = showcasesContent;

interface DynamicItem {
  id: string;
  label: string;
}

/**
 * A list whose items can be added, removed or disabled. When the focused item is removed or
 * disabled, the hook moves the focused id to the nearest enabled item; this demo then moves DOM
 * focus there too, so focus is never lost to the page.
 */
export function DynamicItems({ onFocusedIdChange, onSelectedIdsChange }: KeynavEvents) {
  const [items, setItems] = useState<DynamicItem[]>(dynamic.items);
  const [disabledIds, setDisabledIds] = useState<string[]>([]);
  const nextNumber = useRef(dynamic.items.length + 1);
  const listRef = useRef<HTMLDivElement>(null);
  // The hook learns the focused id on the first key press, not when Tab enters the list, so the
  // demo also remembers the item that last had DOM focus.
  const lastItemId = useRef<string | null>(null);
  // Set by Remove and Disable just before they change the list; the layout effect below reads it
  // after the new list is in the DOM.
  const currentId = () => focusedId ?? lastItemId.current;
  const { containerProps, getItemProps, focusedId } = useKeynav({
    ids: items.map((item) => item.id),
    disabledIds,
    onFocusedIdChange,
    onSelectedIdsChange,
  });

  // After the browser has painted the change (and after Strict Mode has replayed its effects),
  // if the item that had focus is gone or disabled, move DOM focus to the item that holds the
  // tab stop, so focus is not left on the toolbar button.
  const recoverFocusAfter = (from: string) => {
    setTimeout(() => {
      const list = listRef.current;
      const previous = list?.querySelector<HTMLElement>(`[data-item-id="${from}"]`);
      if (previous && previous.getAttribute('aria-disabled') !== 'true') return;
      const active = document.activeElement;
      const onToolbar =
        active instanceof HTMLElement && active.dataset.demoToolbar !== undefined;
      if (active !== document.body && !onToolbar) return;
      list
        ?.querySelector<HTMLElement>('.keynav-playground__item[tabindex="0"]')
        ?.focus();
    });
  };

  const add = () => {
    const number = nextNumber.current++;
    setItems((previous) => [
      ...previous,
      { id: `task-${number}`, label: `${dynamic.newItemPrefix} ${number}` },
    ]);
  };
  const removeFocused = () => {
    const id = currentId();
    if (!id) return;
    setItems((previous) => previous.filter((item) => item.id !== id));
    recoverFocusAfter(id);
    if (lastItemId.current === id) lastItemId.current = null;
  };
  const disableFocused = () => {
    const id = currentId();
    if (!id) return;
    setDisabledIds((previous) =>
      previous.includes(id) ? previous : [...previous, id],
    );
    recoverFocusAfter(id);
  };
  const enableAll = () => setDisabledIds([]);

  return (
    <div className='keynav-playground'>
      <div className='demo-toolbar' role='group' aria-label={dynamic.label}>
        {[
          [dynamic.addLabel, add],
          [dynamic.removeLabel, removeFocused],
          [dynamic.disableLabel, disableFocused],
          [dynamic.enableLabel, enableAll],
        ].map(([label, handler]) => (
          <button
            key={label as string}
            type='button'
            className='demo-toolbar__button'
            data-demo-toolbar=''
            onClick={handler as () => void}
          >
            {label as string}
          </button>
        ))}
      </div>
      <div
        role='toolbar'
        aria-orientation='vertical'
        aria-label={dynamic.label}
        className='keynav-playground__list keynav-playground__list--vertical'
        {...containerProps}
        onFocus={(event) => {
          const id = (event.target as HTMLElement).dataset.itemId;
          if (id) lastItemId.current = id;
        }}
        ref={(element) => {
          listRef.current = element;
          containerProps.ref(element);
        }}
      >
        {items.map((item) => (
          <button
            key={item.id}
            type='button'
            aria-disabled={disabledIds.includes(item.id) || undefined}
            data-item-id={item.id}
            className='keynav-playground__item'
            {...getItemProps(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <output className='keynav-playground__readout'>
        {focusedReadout.label}: {focusedId ?? focusedReadout.empty}
      </output>
      <output className='keynav-playground__readout'>
        {dynamic.disabledReadout.label}:{' '}
        {disabledIds.length > 0
          ? disabledIds.join(', ')
          : dynamic.disabledReadout.empty}
      </output>
    </div>
  );
}
