import { afterEach, describe, expect, it } from 'vitest';
import { AXE_DISABLED_RULES, AXE_EXCLUDED_SELECTORS } from './constants';
import { runAxe } from './axeReport';

function mount(html: string): HTMLElement {
  const root = document.createElement('div');
  root.innerHTML = html;
  document.body.append(root);
  return root;
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('runAxe', () => {
  it('finds nothing in a labeled listbox', async () => {
    mount(
      '<div role="listbox" aria-label="Fruit"><div role="option">Apple</div></div>',
    );
    expect(await runAxe()).toEqual([]);
  });

  it('finds a serious violation in an unlabeled listbox', async () => {
    mount('<div role="listbox"><div role="option">Apple</div></div>');
    const violations = await runAxe();
    const unlabeled = violations.find(({ id }) => id === 'aria-input-field-name');
    expect(unlabeled?.impact).toBe('serious');
    expect(unlabeled?.nodes.length).toBeGreaterThan(0);
    expect(unlabeled?.help).toBeTruthy();
    expect(unlabeled?.helpUrl).toMatch(/^https:/);
  });

  it('finds a critical violation in a button with no name', async () => {
    mount('<button type="button"></button>');
    expect((await runAxe()).find(({ id }) => id === 'button-name')?.impact).toBe(
      'critical',
    );
  });

  it('skips the Storybook chrome it is told to exclude', async () => {
    expect(AXE_EXCLUDED_SELECTORS).toContain('.sb-wrapper');
    mount('<div class="sb-wrapper"><button type="button"></button></div>');
    expect(await runAxe()).toEqual([]);
  });

  it('does not report page-level landmark rules for content with no landmark', async () => {
    mount('<p>Just a paragraph</p>');
    expect(AXE_DISABLED_RULES).toContain('region');
    expect((await runAxe()).map(({ id }) => id)).not.toContain('region');
  });

  it('checks the root it is given and not the rest of the page', async () => {
    const outside = mount('<button type="button"></button>');
    const inside = mount('<button type="button">Named</button>');
    expect(outside).toBeInTheDocument();
    expect(await runAxe(inside)).toEqual([]);
  });
});
