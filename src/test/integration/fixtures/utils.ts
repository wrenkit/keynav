import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Options as UserEventOptions } from '@testing-library/user-event';
import { createElement, Fragment } from 'react';
import type { ReactElement } from 'react';
import { DialogList } from '../DialogList';
import type { DialogListProps } from '../DialogList';
import { Grid } from '../Grid';
import type { GridProps } from '../Grid';
import { Listbox } from '../Listbox';
import type { ListboxItem, ListboxProps } from '../Listbox';
import { Masonry } from '../Masonry';
import type { MasonryProps } from '../Masonry';
import { expectSingleTabStop } from '../keyboardSession';
import { AFTER_LABEL, BEFORE_LABEL } from './constants';
import type { RenderedCollection, RenderedDialog } from './types';

/** A copy of the items where the given ids are disabled. */
export function disableItems(items: ListboxItem[], ids: string[]): ListboxItem[] {
  return items.map((item) =>
    ids.includes(item.id) ? { ...item, disabled: true } : item,
  );
}

/**
 * Renders a collection between a button before and a button after, so a test can Tab in and out,
 * and sets up a user. `role` is the role of the collection element.
 */
function renderBetween(
  collection: ReactElement,
  role: string,
  userOptions?: UserEventOptions,
): RenderedCollection {
  const result = render(
    createElement(
      Fragment,
      null,
      createElement('button', null, BEFORE_LABEL),
      collection,
      createElement('button', null, AFTER_LABEL),
    ),
  );
  const user = userEvent.setup(userOptions);
  const before = screen.getByRole('button', { name: BEFORE_LABEL });
  const list = screen.getByRole(role);
  return {
    ...result,
    user,
    list,
    before,
    after: screen.getByRole('button', { name: AFTER_LABEL }),
    enter: async () => {
      before.focus();
      await user.tab();
      expectSingleTabStop(list);
    },
  };
}

/** Renders the listbox between two buttons. The collection is the one `role="listbox"`. */
export function renderListbox(
  props: ListboxProps,
  userOptions?: UserEventOptions,
): RenderedCollection {
  return renderBetween(createElement(Listbox, props), 'listbox', userOptions);
}

/** Renders the grid between two buttons. The collection is the one `role="grid"`. */
export function renderGrid(
  props: GridProps,
  userOptions?: UserEventOptions,
): RenderedCollection {
  return renderBetween(createElement(Grid, props), 'grid', userOptions);
}

/** Renders the masonry wall between two buttons. The collection is the one `role="toolbar"`. */
export function renderMasonry(
  props: MasonryProps,
  userOptions?: UserEventOptions,
): RenderedCollection {
  return renderBetween(createElement(Masonry, props), 'toolbar', userOptions);
}

/**
 * Renders the dialog opener between two buttons. The dialog is not open yet. Its collection is
 * the `role="listbox"` that exists once a test opens it, so `list` is read lazily.
 */
export function renderDialogList(
  props: DialogListProps,
  userOptions?: UserEventOptions,
  wrapper?: (element: ReactElement) => ReactElement,
): RenderedDialog {
  const element = createElement(DialogList, props);
  const result = render(
    createElement(
      Fragment,
      null,
      createElement('button', null, BEFORE_LABEL),
      wrapper ? wrapper(element) : element,
      createElement('button', null, AFTER_LABEL),
    ),
  );
  return {
    ...result,
    user: userEvent.setup(userOptions),
    before: screen.getByRole('button', { name: BEFORE_LABEL }),
    after: screen.getByRole('button', { name: AFTER_LABEL }),
    opener: screen.getByRole('button', { name: props.openLabel }),
    getDialog: () => screen.queryByRole('dialog'),
    getList: () => screen.getByRole('listbox'),
    getClose: () => screen.getByRole('button', { name: props.closeLabel }),
  };
}
