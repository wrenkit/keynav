import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { composeStories } from '@storybook/react-vite';
import { focusTrapContent } from '@content/focusTrap';
import { KeyboardKey } from '@keys/KeyboardKey';
import * as stories from './story/useFocusTrap.stories';
import * as examples from './story/example';

const { Playground } = composeStories(stories);
const { openLabel, dialog, controls } = focusTrapContent;

function keyboard(key: KeyboardKey) {
  return `{${key}}`;
}

function getOpener() {
  return screen.getByRole('button', { name: openLabel });
}

function getDialog() {
  return screen.getByRole('dialog', { name: dialog.title });
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('focus trap content', () => {
  it('has a non-empty label for every piece of text the demo shows', () => {
    const labels = [
      openLabel,
      dialog.title,
      dialog.description,
      dialog.closeLabel,
      dialog.fieldLabel,
      dialog.saveLabel,
      ...Object.values(controls),
    ];
    for (const label of labels) expect(label.trim()).not.toBe('');
  });
});

describe('Playground story: the dialog', () => {
  it('shows the opener and no dialog at first', () => {
    render(<Playground />);
    expect(getOpener()).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('opens a modal dialog named and described from content, and moves focus to the field', async () => {
    render(<Playground />);
    await userEvent.click(getOpener());
    const modal = getDialog();
    expect(modal).toHaveAttribute('aria-modal', 'true');
    expect(modal).toHaveAccessibleDescription(dialog.description);
    expect(screen.getByRole('textbox', { name: dialog.fieldLabel })).toHaveFocus();
  });

  it('focuses the first tabbable element when the initialFocus control is off', async () => {
    render(<Playground initialFocus={false} />);
    await userEvent.click(getOpener());
    expect(screen.getByRole('button', { name: dialog.closeLabel })).toHaveFocus();
  });

  it('keeps Tab and Shift+Tab inside the dialog', async () => {
    render(<Playground />);
    await userEvent.click(getOpener());
    await userEvent.tab();
    expect(screen.getByRole('button', { name: dialog.saveLabel })).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole('button', { name: dialog.closeLabel })).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(screen.getByRole('button', { name: dialog.saveLabel })).toHaveFocus();
  });

  it('closes on Escape and returns focus to the opener', async () => {
    render(<Playground />);
    await userEvent.click(getOpener());
    await userEvent.keyboard(keyboard(KeyboardKey.Escape));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(getOpener()).toHaveFocus();
  });

  it.each([dialog.closeLabel, dialog.saveLabel])(
    'closes with the %s button and returns focus to the opener',
    async (name) => {
      render(<Playground />);
      await userEvent.click(getOpener());
      await userEvent.click(screen.getByRole('button', { name }));
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(getOpener()).toHaveFocus();
    },
  );

  it('leaves focus alone on close when the returnFocus control is off', async () => {
    render(<Playground returnFocus={false} />);
    await userEvent.click(getOpener());
    await userEvent.keyboard(keyboard(KeyboardKey.Escape));
    expect(getOpener()).not.toHaveFocus();
  });

  it('opens again after it was closed', async () => {
    render(<Playground />);
    await userEvent.click(getOpener());
    await userEvent.keyboard(keyboard(KeyboardKey.Escape));
    await userEvent.click(getOpener());
    expect(getDialog()).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: dialog.fieldLabel })).toHaveFocus();
  });
});

describe('Playground story: controls and snippets', () => {
  it('describes each control with text from content', () => {
    const { argTypes } = Playground;
    expect(argTypes.initialFocus?.description).toBe(controls.initialFocus);
    expect(argTypes.returnFocus?.description).toBe(controls.returnFocus);
  });

  it('starts with the field as the initial focus and focus returning', () => {
    expect(Playground.args.initialFocus).toBe(true);
    expect(Playground.args.returnFocus).toBe(true);
  });

  it('exports only non-empty string snippets from example.ts', () => {
    const snippets = Object.values(examples);
    expect(snippets.length).toBeGreaterThan(0);
    for (const snippet of snippets) {
      expect(typeof snippet).toBe('string');
      expect(snippet.trim()).not.toBe('');
    }
  });
});
