import { afterEach, describe, expect, it } from 'vitest';
import { createTrapStack, getTabbables } from './utils';

let container: HTMLElement;

function render(html: string): HTMLElement {
  container = document.createElement('div');
  container.innerHTML = html;
  document.body.append(container);
  return container;
}

function ids(elements: HTMLElement[]): string[] {
  return elements.map((element) => element.id);
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('getTabbables', () => {
  it('returns the tabbable elements in document order', () => {
    render(`
      <a id="link" href="/x">Link</a>
      <button id="button">Button</button>
      <input id="input" />
      <select id="select"><option>a</option></select>
      <textarea id="textarea"></textarea>
      <details><summary id="summary">Summary</summary>Body</details>
      <div id="zero" tabindex="0"></div>
      <div id="editable" contenteditable="true"></div>
    `);
    expect(ids(getTabbables(container))).toEqual([
      'link',
      'button',
      'input',
      'select',
      'textarea',
      'summary',
      'zero',
      'editable',
    ]);
  });

  it('is empty for an empty container and for one with no tabbable element', () => {
    expect(getTabbables(render(''))).toEqual([]);
    expect(getTabbables(render('<p id="text">Text</p><div id="plain"></div>'))).toEqual(
      [],
    );
  });

  it('does not include the container itself', () => {
    render('<button id="inside">x</button>');
    container.tabIndex = 0;
    expect(ids(getTabbables(container))).toEqual(['inside']);
  });

  it('finds elements nested at any depth', () => {
    render('<div><section><div><button id="deep">x</button></div></section></div>');
    expect(ids(getTabbables(container))).toEqual(['deep']);
  });

  describe('skips what the keyboard cannot reach', () => {
    it('disabled controls, including those in a disabled fieldset', () => {
      render(`
        <button id="off" disabled>x</button>
        <input id="inputOff" disabled />
        <fieldset disabled><button id="grouped">x</button></fieldset>
        <button id="on">x</button>
      `);
      expect(ids(getTabbables(container))).toEqual(['on']);
    });

    it('hidden inputs', () => {
      render('<input id="secret" type="hidden" /><input id="shown" />');
      expect(ids(getTabbables(container))).toEqual(['shown']);
    });

    it('a negative tabindex, whatever the element', () => {
      render(`
        <button id="minus" tabindex="-1">x</button>
        <div id="minusDiv" tabindex="-1"></div>
        <div id="editableMinus" contenteditable="true" tabindex="-1"></div>
        <button id="on">x</button>
      `);
      expect(ids(getTabbables(container))).toEqual(['on']);
    });

    it('a link with no href', () => {
      render('<a id="anchor">x</a><a id="link" href="/x">x</a>');
      expect(ids(getTabbables(container))).toEqual(['link']);
    });

    it('the hidden attribute, on the element or an ancestor', () => {
      render(`
        <button id="own" hidden>x</button>
        <div hidden><button id="child">x</button></div>
        <button id="on">x</button>
      `);
      expect(ids(getTabbables(container))).toEqual(['on']);
    });

    it('display none, on the element or an ancestor', () => {
      render(`
        <button id="own" style="display: none">x</button>
        <div style="display: none"><div><button id="child">x</button></div></div>
        <button id="on">x</button>
      `);
      expect(ids(getTabbables(container))).toEqual(['on']);
    });

    it('visibility hidden, inherited, unless a descendant sets it visible again', () => {
      render(`
        <button id="own" style="visibility: hidden">x</button>
        <div style="visibility: hidden">
          <button id="inherited">x</button>
          <button id="again" style="visibility: visible">x</button>
        </div>
        <button id="collapsed" style="visibility: collapse">x</button>
        <button id="on">x</button>
      `);
      expect(ids(getTabbables(container))).toEqual(['again', 'on']);
    });

    it('an inert subtree, and a container that is inside one', () => {
      render(`
        <button id="own" inert>x</button>
        <div inert><button id="child">x</button></div>
        <button id="on">x</button>
      `);
      expect(ids(getTabbables(container))).toEqual(['on']);

      const outer = document.createElement('div');
      outer.setAttribute('inert', '');
      outer.append(container);
      document.body.append(outer);
      expect(getTabbables(container)).toEqual([]);
    });

    it('an element with the hidden attribute that a style makes visible again', () => {
      render('<button id="shown" hidden style="display: block">x</button>');
      expect(ids(getTabbables(container))).toEqual(['shown']);
    });

    it('a container that is itself hidden', () => {
      render('<button id="inside">x</button>');
      container.style.display = 'none';
      expect(getTabbables(container)).toEqual([]);
    });
  });

  it('treats elements as shown in a document that has no window to read styles from', () => {
    const detached = new DOMParser().parseFromString(
      '<body><div id="root"><button id="a">a</button></div></body>',
      'text/html',
    );
    expect(detached.defaultView).toBeNull();
    expect(ids(getTabbables(detached.getElementById('root') as HTMLElement))).toEqual([
      'a',
    ]);
  });

  it('orders a positive tabindex first, ascending, then the rest in document order', () => {
    render(`
      <button id="a">a</button>
      <button id="three" tabindex="3">3</button>
      <button id="b" tabindex="0">b</button>
      <button id="one" tabindex="1">1</button>
      <button id="threeAgain" tabindex="3">3</button>
    `);
    expect(ids(getTabbables(container))).toEqual([
      'one',
      'three',
      'threeAgain',
      'a',
      'b',
    ]);
  });
});

describe('createTrapStack', () => {
  it('has no top while it is empty', () => {
    const stack = createTrapStack<string>();
    expect(stack.isTop('a')).toBe(false);
  });

  it('makes the last pushed entry the top', () => {
    const stack = createTrapStack<string>();
    stack.push('a');
    stack.push('b');
    expect(stack.isTop('a')).toBe(false);
    expect(stack.isTop('b')).toBe(true);
  });

  it('gives the top back to the previous entry when the top is removed', () => {
    const stack = createTrapStack<string>();
    stack.push('a');
    stack.push('b');
    stack.remove('b');
    expect(stack.isTop('a')).toBe(true);
  });

  it('keeps the top when an entry below it is removed', () => {
    const stack = createTrapStack<string>();
    stack.push('a');
    stack.push('b');
    stack.remove('a');
    expect(stack.isTop('b')).toBe(true);
    stack.remove('b');
    expect(stack.isTop('b')).toBe(false);
  });

  it('ignores removing an entry that is not in it, and pushing one twice', () => {
    const stack = createTrapStack<string>();
    stack.push('a');
    stack.push('a');
    stack.remove('missing');
    expect(stack.isTop('a')).toBe(true);
    stack.remove('a');
    expect(stack.isTop('a')).toBe(false);
  });
});
