import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Options as UserEventOptions } from '@testing-library/user-event';
import { createElement, Fragment } from 'react';
import { Listbox } from '../Listbox';
import type { ListboxItem, ListboxProps } from '../Listbox';
import { AFTER_LABEL, BEFORE_LABEL } from './constants';
import type { RenderedListbox } from './types';

/** A copy of the items where the given ids are disabled. */
export function disableItems(items: ListboxItem[], ids: string[]): ListboxItem[] {
  return items.map((item) =>
    ids.includes(item.id) ? { ...item, disabled: true } : item,
  );
}

/**
 * Renders the listbox between a button before and a button after, so a test can Tab in and out,
 * and sets up a user. The listbox is the one `role="listbox"` element.
 */
export function renderListbox(
  props: ListboxProps,
  userOptions?: UserEventOptions,
): RenderedListbox {
  const result = render(
    createElement(
      Fragment,
      null,
      createElement('button', null, BEFORE_LABEL),
      createElement(Listbox, props),
      createElement('button', null, AFTER_LABEL),
    ),
  );
  const user = userEvent.setup(userOptions);
  const before = screen.getByRole('button', { name: BEFORE_LABEL });
  return {
    ...result,
    user,
    list: screen.getByRole('listbox'),
    before,
    after: screen.getByRole('button', { name: AFTER_LABEL }),
    enter: async () => {
      before.focus();
      await user.tab();
    },
  };
}
