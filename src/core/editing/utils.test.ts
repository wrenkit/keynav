import { afterEach, describe, expect, it } from 'vitest';
import { isEditableTarget } from './utils';

function mount<T extends HTMLElement>(
  element: T,
  parent: HTMLElement = document.body,
): T {
  parent.append(element);
  return element;
}

function makeInput(type?: string): HTMLInputElement {
  const input = document.createElement('input');
  if (type !== undefined) input.setAttribute('type', type);
  return input;
}

function makeEditableHost(value: string): HTMLDivElement {
  const host = document.createElement('div');
  host.setAttribute('contenteditable', value);
  return host;
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('isEditableTarget', () => {
  describe('inputs that accept text', () => {
    it.each([
      'text',
      'search',
      'email',
      'url',
      'tel',
      'password',
      'number',
      'date',
      'datetime-local',
      'month',
      'week',
      'time',
    ])('treats type=%s as editable', (type) => {
      expect(isEditableTarget(mount(makeInput(type)))).toBe(true);
    });

    it('treats an input without a type, and with an unknown type, as text', () => {
      expect(isEditableTarget(mount(makeInput()))).toBe(true);
      expect(isEditableTarget(mount(makeInput('nonsense')))).toBe(true);
    });

    it('reads the type without caring about its case', () => {
      expect(isEditableTarget(mount(makeInput('TEXT')))).toBe(true);
      expect(isEditableTarget(mount(makeInput('CheckBox')))).toBe(false);
    });
  });

  describe('inputs that do not accept text', () => {
    it.each([
      'checkbox',
      'radio',
      'button',
      'submit',
      'reset',
      'image',
      'file',
      'color',
      'range',
      'hidden',
    ])('does not treat type=%s as editable', (type) => {
      expect(isEditableTarget(mount(makeInput(type)))).toBe(false);
    });
  });

  it('treats a textarea and a select as editable', () => {
    expect(isEditableTarget(mount(document.createElement('textarea')))).toBe(true);
    expect(isEditableTarget(mount(document.createElement('select')))).toBe(true);
  });

  describe('contenteditable', () => {
    it.each(['', 'true', 'plaintext-only'])(
      'treats an element with contenteditable=%j as editable',
      (value) => {
        expect(isEditableTarget(mount(makeEditableHost(value)))).toBe(true);
      },
    );

    it('treats an element inside an editable host as editable', () => {
      const host = mount(makeEditableHost('true'));
      const inner = mount(document.createElement('span'), host);
      expect(isEditableTarget(inner)).toBe(true);
    });

    it('does not treat contenteditable=false as editable', () => {
      expect(isEditableTarget(mount(makeEditableHost('false')))).toBe(false);
    });

    it('lets the nearest contenteditable decide', () => {
      const host = mount(makeEditableHost('true'));
      const locked = mount(makeEditableHost('false'), host);
      const inner = mount(document.createElement('span'), locked);
      expect(isEditableTarget(inner)).toBe(false);
      expect(isEditableTarget(locked)).toBe(false);
      expect(isEditableTarget(host)).toBe(true);
    });
  });

  it.each(['button', 'a', 'div', 'li', 'span', 'ul', 'label'])(
    'does not treat a %s as editable',
    (tag) => {
      expect(isEditableTarget(mount(document.createElement(tag)))).toBe(false);
    },
  );

  it('does not treat an input inside a plain item as making the item editable', () => {
    const item = mount(document.createElement('li'));
    mount(makeInput('text'), item);
    expect(isEditableTarget(item)).toBe(false);
  });

  it('is false for a target that is not an element', () => {
    expect(isEditableTarget(null)).toBe(false);
    expect(isEditableTarget(document)).toBe(false);
    expect(isEditableTarget(window)).toBe(false);
    expect(isEditableTarget(document.createTextNode('text'))).toBe(false);
  });
});
