import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import * as useFocusTrapEntry from '@use-focus-trap';
import { useFocusTrap } from '@use-focus-trap';

function Dialog() {
  const ref = useFocusTrap();
  return (
    <div ref={ref}>
      <button>first</button>
      <button>second</button>
    </div>
  );
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('the use-focus-trap entry', () => {
  it('exports useFocusTrap and nothing else at runtime', () => {
    expect(Object.keys(useFocusTrapEntry)).toEqual(['useFocusTrap']);
    expect(typeof useFocusTrap).toBe('function');
  });

  it('gives a hook that moves focus into its element when the element mounts', () => {
    render(<Dialog />);
    expect(screen.getByRole('button', { name: 'first' })).toHaveFocus();
  });
});
