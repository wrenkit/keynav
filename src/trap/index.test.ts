import { afterEach, describe, expect, it } from 'vitest';
import * as trapEntry from '@trap';
import { createFocusTrap } from '@trap';

afterEach(() => {
  document.body.replaceChildren();
});

describe('the trap entry', () => {
  it('exports createFocusTrap and nothing else at runtime', () => {
    expect(Object.keys(trapEntry)).toEqual(['createFocusTrap']);
    expect(typeof createFocusTrap).toBe('function');
  });

  it('makes a trap that moves focus into its container when it is activated', () => {
    document.body.innerHTML =
      '<button id="opener">open</button><div id="box"><button id="inside">inside</button></div>';
    const opener = document.getElementById('opener') as HTMLElement;
    const container = document.getElementById('box') as HTMLElement;
    opener.focus();
    const trap = createFocusTrap(container);
    trap.activate();
    expect(document.activeElement).toBe(document.getElementById('inside'));
    trap.deactivate();
    expect(document.activeElement).toBe(opener);
  });
});
