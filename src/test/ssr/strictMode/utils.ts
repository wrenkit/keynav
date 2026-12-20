import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createElement, Fragment, StrictMode } from 'react';
import { AFTER_LABEL, BEFORE_LABEL } from '@test/integration/fixtures/constants';
import { expectSingleTabStop } from '@test/integration/keyboardSession';
import { Listbox } from '@test/integration/Listbox';
import type { ListboxProps } from '@test/integration/Listbox';
import type { StrictListbox } from './types';

function strictTree(props: ListboxProps) {
  return createElement(
    StrictMode,
    null,
    createElement(
      Fragment,
      null,
      createElement('button', null, BEFORE_LABEL),
      createElement(Listbox, props),
      createElement('button', null, AFTER_LABEL),
    ),
  );
}

/**
 * Renders the listbox between two buttons inside `StrictMode`. The shared `renderListbox` has no
 * wrapper option, and Strict Mode has to wrap the whole tree to double every effect.
 */
export function renderStrictListbox(props: ListboxProps): StrictListbox {
  const { rerender, ...result } = render(strictTree(props));
  const before = screen.getByRole('button', { name: BEFORE_LABEL });
  const list = screen.getByRole('listbox');
  const user = userEvent.setup();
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
    update: (next) => rerender(strictTree(next)),
  };
}
