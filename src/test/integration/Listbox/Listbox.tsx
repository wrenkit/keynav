import { KeynavSelection, useKeynav } from '@react';
import { ITEM_ID_ATTRIBUTE } from '../keyboardSession';
import { DEFAULT_INPUT_TYPE } from './constants';
import type { ListboxProps } from './types';

/**
 * A listbox built the way an app would: `useKeynav` for the keys and the roving tab stop, plain
 * markup with the right roles, and an optional text field inside one option.
 */
export function Listbox({ label, items, editField, ...options }: ListboxProps) {
  const nav = useKeynav({
    ...options,
    ids: items.map(({ id }) => id),
    disabledIds: items.filter(({ disabled }) => disabled).map(({ id }) => id),
  });
  return (
    <ul
      role='listbox'
      aria-label={label}
      aria-multiselectable={options.selection === KeynavSelection.Multiple || undefined}
      dir={options.rtl ? 'rtl' : undefined}
      {...nav.containerProps}
    >
      {items.map(({ id, label: itemLabel, disabled }) => (
        <li
          key={id}
          role='option'
          aria-disabled={disabled || undefined}
          {...{ [ITEM_ID_ATTRIBUTE]: id }}
          {...nav.getItemProps(id)}
        >
          {itemLabel}
          {editField?.itemId === id && (
            <input
              type={editField.inputType ?? DEFAULT_INPUT_TYPE}
              aria-label={editField.label}
            />
          )}
        </li>
      ))}
    </ul>
  );
}
