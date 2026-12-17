import { KeynavLayout, KeynavSelection, useKeynav } from '@react';
import { ITEM_ID_ATTRIBUTE } from '../keyboardSession';
import type { GridProps } from './types';
import { chunkRows } from './utils';

/**
 * A grid built the way an app would: `useKeynav` with the grid layout, `role="grid"` with rows
 * and gridcells, and the row and column indices `getItemProps` returns.
 */
export function Grid({ label, items, columns, ...options }: GridProps) {
  const nav = useKeynav({
    ...options,
    layout: KeynavLayout.Grid,
    columns,
    ids: items.map(({ id }) => id),
    disabledIds: items.filter(({ disabled }) => disabled).map(({ id }) => id),
  });
  return (
    <div
      role='grid'
      aria-label={label}
      aria-multiselectable={options.selection === KeynavSelection.Multiple || undefined}
      dir={options.rtl ? 'rtl' : undefined}
      {...nav.containerProps}
    >
      {chunkRows(items, columns).map((row) => (
        <div key={row[0].id} role='row'>
          {row.map(({ id, label: cellLabel, disabled }) => (
            <div
              key={id}
              role='gridcell'
              aria-disabled={disabled || undefined}
              {...{ [ITEM_ID_ATTRIBUTE]: id }}
              {...nav.getItemProps(id)}
            >
              {cellLabel}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
