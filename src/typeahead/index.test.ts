import { afterEach, describe, expect, it } from 'vitest';
import { createKeynav } from '@core/createKeynav';
import * as typeaheadEntry from '@typeahead';
import { createTypeahead } from '@typeahead';

const FRUIT = ['apple', 'banana', 'cherry'];

function createFruit(options: Parameters<typeof createKeynav>[0] = { ids: FRUIT }) {
  const keynav = createKeynav(options);
  FRUIT.forEach((id) => {
    const element = document.createElement('button');
    element.textContent = id;
    document.body.append(element);
    keynav.register(id, element);
  });
  return keynav;
}

function type(keynav: ReturnType<typeof createKeynav>, key: string) {
  return keynav.handleKeyDown(new KeyboardEvent('keydown', { key }));
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('the typeahead entry', () => {
  it('exports createTypeahead and nothing else at runtime', () => {
    expect(Object.keys(typeaheadEntry)).toEqual(['createTypeahead']);
    expect(typeof createTypeahead).toBe('function');
  });

  it('makes a separate buffer each time it is called', () => {
    expect(createTypeahead()).not.toBe(createTypeahead());
  });

  it('turns typeahead on for a core controller when passed as typeaheadHandler', () => {
    const keynav = createFruit({ ids: FRUIT, typeaheadHandler: createTypeahead });
    expect(type(keynav, 'b')).toBe(true);
    expect(keynav.focusedId).toBe('banana');
    keynav.destroy();
  });

  it('is the only way core gets typeahead: without the handler no key is typeahead', () => {
    const keynav = createFruit();
    expect(type(keynav, 'b')).toBe(false);
    expect(keynav.focusedId).toBeNull();
    keynav.destroy();
  });
});
