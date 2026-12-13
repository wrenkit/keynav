// Imports every public subpath from the built package (through the exports map, in ESM and CJS)
// and checks the expected export names and enum values. Run after `npm run build`.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { readdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const require = createRequire(import.meta.url);

const KEYNAV_SELECTION_VALUES = {
  None: 'none',
  Single: 'single',
  Multiple: 'multiple',
};

const CORE_ENUMS = {
  KeynavLayout: {
    Vertical: 'vertical',
    Horizontal: 'horizontal',
    Grid: 'grid',
    Spatial: 'spatial',
  },
  KeynavSelection: { None: 'none', Single: 'single', Multiple: 'multiple' },
  SelectionModel: { Replace: 'replace', Toggle: 'toggle' },
  SelectMode: { Replace: 'replace', Toggle: 'toggle', Range: 'range' },
};

const KEYBOARD_KEYS = [
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Home',
  'End',
  'PageUp',
  'PageDown',
  'Enter',
  'NumpadEnter',
  'Space',
  'Escape',
  'Tab',
  'F2',
  'F10',
  'ContextMenu',
];

const SUBPATHS = [
  {
    specifier: '@wrenkit/keynav',
    exportsByName: CORE_ENUMS,
    functionNames: ['useKeynav'],
    files: 'index',
    client: true,
  },
  {
    specifier: '@wrenkit/keynav/core',
    exportsByName: CORE_ENUMS,
    functionNames: ['createKeynav'],
    files: 'core',
    client: false,
  },
  {
    specifier: '@wrenkit/keynav/keys',
    exportsByName: {
      KeyboardKey: Object.fromEntries(KEYBOARD_KEYS.map((key) => [key, key])),
    },
    functionNames: [
      'isActivationKey',
      'isMenuKey',
      'isRangeModifier',
      'isRenameKey',
      'isSelectAllKey',
      'isToggleModifier',
    ],
    files: 'keys',
    client: false,
  },
  {
    specifier: '@wrenkit/keynav/spatial',
    exportsByName: {},
    functionNames: ['getSpatialTargetId'],
    files: 'spatial',
    client: false,
  },
  {
    specifier: '@wrenkit/keynav/typeahead',
    exportsByName: {},
    functionNames: ['createTypeahead'],
    files: 'typeahead',
    client: false,
  },
  {
    specifier: '@wrenkit/keynav/selection',
    exportsByName: {},
    functionNames: ['createSelection'],
    files: 'selection',
    client: false,
  },
  {
    specifier: '@wrenkit/keynav/trap',
    exportsByName: {},
    functionNames: ['createFocusTrap'],
    files: 'trap',
    client: false,
  },
  {
    specifier: '@wrenkit/keynav/use-focus-trap',
    exportsByName: {},
    functionNames: ['useFocusTrap'],
    files: 'use-focus-trap',
    client: true,
  },
];

const FORMATS = [
  { name: 'ESM', load: (specifier) => import(specifier), extension: 'js' },
  { name: 'CJS', load: (specifier) => require(specifier), extension: 'cjs' },
];

function assertExports(moduleNamespace, exportsByName, functionNames) {
  assert.deepEqual(
    Object.keys(moduleNamespace).sort(),
    [...Object.keys(exportsByName), ...functionNames].sort(),
  );
  for (const name of functionNames) {
    assert.equal(typeof moduleNamespace[name], 'function', name);
  }
  for (const [name, members] of Object.entries(exportsByName)) {
    assert.deepEqual({ ...moduleNamespace[name] }, members, name);
  }
}

for (const {
  specifier,
  exportsByName,
  functionNames = [],
  files,
  client,
} of SUBPATHS) {
  for (const { name, load, extension } of FORMATS) {
    test(`${name} ${specifier} exports the expected names`, async () => {
      assertExports(await load(specifier), exportsByName, functionNames);
    });

    test(`dist/${files}.${extension} ${client ? 'starts with' : 'has no'} "use client"`, async () => {
      const source = await readFile(
        new URL(`../dist/${files}.${extension}`, import.meta.url),
        'utf8',
      );
      assert.equal(source.startsWith('"use client";'), client);
      assert.equal(source.slice(1).includes('"use client"'), false);
    });
  }
}

// Node has no window or document, so this also checks the core is safe to create on a server.
for (const { name, load } of FORMATS) {
  test(`${name} @wrenkit/keynav/core creates a controller without a DOM`, async () => {
    const { createKeynav } = await load('@wrenkit/keynav/core');
    const keynav = createKeynav({ ids: ['a', 'b'], disabledIds: ['a'] });
    assert.equal(keynav.getTabIndex('a'), -1);
    assert.equal(keynav.getTabIndex('b'), 0);
    keynav.destroy();
  });
}

// Two items side by side, as plain objects: Node has no DOM, so the boxes are written out.
function fakeElement(left) {
  return {
    getBoundingClientRect: () => ({ left, top: 0, width: 100, height: 40 }),
    focus() {},
  };
}

for (const { name, load } of FORMATS) {
  test(`${name} the spatial entry plugs into a core controller`, async () => {
    const { createKeynav, KeynavLayout } = await load('@wrenkit/keynav/core');
    const { getSpatialTargetId } = await load('@wrenkit/keynav/spatial');
    const keynav = createKeynav({
      ids: ['a', 'b'],
      layout: KeynavLayout.Spatial,
      spatialHandler: getSpatialTargetId,
    });
    keynav.register('a', fakeElement(0));
    keynav.register('b', fakeElement(110));
    keynav.setFocusedId('a');
    assert.equal(keynav.handleKeyDown({ key: 'ArrowRight', altKey: false }), true);
    assert.equal(keynav.focusedId, 'b');
    keynav.destroy();
  });
}

for (const { name, load } of FORMATS) {
  const typeKey = (keynav, key) =>
    keynav.handleKeyDown({ key, altKey: false, ctrlKey: false, metaKey: false });

  test(`${name} the typeahead entry plugs into a core controller`, async () => {
    const { createKeynav } = await load('@wrenkit/keynav/core');
    const { createTypeahead } = await load('@wrenkit/keynav/typeahead');
    const keynav = createKeynav({
      ids: ['apple', 'banana', 'cherry'],
      typeaheadHandler: createTypeahead,
    });
    keynav.register('banana', { textContent: 'Banana', focus() {} });
    assert.equal(typeKey(keynav, 'b'), true);
    assert.equal(keynav.focusedId, 'banana');
    keynav.destroy();
  });

  test(`${name} a core controller without the typeahead handler has no typeahead`, async () => {
    const { createKeynav } = await load('@wrenkit/keynav/core');
    const keynav = createKeynav({ ids: ['apple', 'banana', 'cherry'] });
    keynav.register('banana', { textContent: 'Banana', focus() {} });
    assert.equal(typeKey(keynav, 'b'), false);
    assert.equal(keynav.focusedId, null);
    keynav.destroy();
  });
}

// The spatial layout ships only in its own entry: an app that imports the core or the React
// root without `@wrenkit/keynav/spatial` must not get its code. These names only exist there.
const SPATIAL_CODE_PATTERN =
  /\b(getSpatialTargetId|pickNeighbor|pickWrapTarget|getNeighbors)\b/;

/** The source of a built entry and of every local chunk it imports, followed recursively. */
async function readWithChunks(file, seen = new Set()) {
  if (seen.has(file)) return '';
  seen.add(file);
  const source = await readFile(new URL(`../dist/${file}`, import.meta.url), 'utf8');
  const chunks = [
    ...source.matchAll(/(?:from |import |require\()["']\.\/([^"']+)["']/g),
  ].map(([, chunk]) => chunk);
  const nested = await Promise.all(chunks.map((chunk) => readWithChunks(chunk, seen)));
  return [source, ...nested].join('\n');
}

for (const file of ['core.js', 'core.cjs', 'index.js', 'index.cjs']) {
  test(`dist/${file} and its chunks contain no spatial layout code`, async () => {
    assert.equal(SPATIAL_CODE_PATTERN.test(await readWithChunks(file)), false);
  });
}

for (const file of ['spatial.js', 'spatial.cjs']) {
  test(`dist/${file} contains the spatial layout code`, async () => {
    assert.equal(SPATIAL_CODE_PATTERN.test(await readWithChunks(file)), true);
  });
}

// The keys entry stands alone: it must not pull in the core or React, in either format. These
// names only exist there (the enums, the controller, the units and the hook).
const NON_KEYS_CODE_PATTERN =
  /\b(createKeynav|createRegistry|createMeasure|createTypeahead|getSpatialTargetId|KeynavLayout|useKeynav)\b|["']react["']/;

for (const file of ['keys.js', 'keys.cjs']) {
  test(`dist/${file} and its chunks contain no core or React code`, async () => {
    const source = await readWithChunks(file);
    assert.equal(NON_KEYS_CODE_PATTERN.test(source), false);
    assert.equal(source.includes('isToggleModifier'), true);
  });
}

for (const { name, load } of FORMATS) {
  test(`${name} the key predicates decide the platform from the navigator, and run without one`, async () => {
    const { isToggleModifier, isSelectAllKey, isMenuKey, isActivationKey } =
      await load('@wrenkit/keynav/keys');
    const ctrl = { ctrlKey: true, metaKey: false, altKey: false, shiftKey: false };
    const meta = { ...ctrl, ctrlKey: false, metaKey: true };
    assert.equal(isToggleModifier(meta, true), true);
    assert.equal(isToggleModifier(ctrl, true), false);
    assert.equal(isSelectAllKey({ ...ctrl, key: 'a' }, false), true);
    assert.equal(
      isMenuKey({ ...ctrl, ctrlKey: false, shiftKey: true, key: 'F10', code: 'F10' }),
      true,
    );
    assert.equal(
      isActivationKey({ ...ctrl, ctrlKey: false, key: '', code: 'NumpadEnter' }),
      true,
    );

    const original = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
    try {
      for (const [navigator, expected] of [
        [{ platform: 'MacIntel' }, true],
        [{ platform: 'Win32' }, false],
        [undefined, false],
      ]) {
        Object.defineProperty(globalThis, 'navigator', {
          value: navigator,
          configurable: true,
        });
        assert.equal(isToggleModifier(meta), expected);
      }
    } finally {
      if (original) Object.defineProperty(globalThis, 'navigator', original);
      else Reflect.deleteProperty(globalThis, 'navigator');
    }
  });
}

for (const { name, load } of FORMATS) {
  const ITEMS = ['a', 'b', 'c', 'd'];

  test(`${name} the selection entry plugs into a core controller`, async () => {
    const { createKeynav } = await load('@wrenkit/keynav/core');
    const { createSelection } = await load('@wrenkit/keynav/selection');
    const keynav = createKeynav({
      ids: ITEMS,
      selection: 'multiple',
      selectionHandler: createSelection,
    });
    keynav.select('b', 'replace');
    keynav.select('d', 'range');
    assert.deepEqual(keynav.selectedIds, ['b', 'c', 'd']);
    keynav.destroy();
  });

  test(`${name} a core controller without the selection handler selects nothing`, async () => {
    const { createKeynav } = await load('@wrenkit/keynav/core');
    const keynav = createKeynav({ ids: ITEMS, selection: 'multiple' });
    keynav.select('b', 'replace');
    keynav.selectAll();
    assert.deepEqual(keynav.selectedIds, []);
    keynav.destroy();
  });
}

// Selection ships in its own entry, and the React root carries it as its default. These names
// only exist in the selection unit.
const SELECTION_CODE_PATTERN =
  /\b(createSelection|pruneSelection|getRangeIds|getOrderedIds|canSelect)\b/;

for (const file of ['core.js', 'core.cjs']) {
  test(`dist/${file} and its chunks contain no selection code`, async () => {
    assert.equal(SELECTION_CODE_PATTERN.test(await readWithChunks(file)), false);
  });
}

for (const file of ['index.js', 'index.cjs']) {
  test(`dist/${file} carries the selection code the React root injects by default`, async () => {
    assert.equal(SELECTION_CODE_PATTERN.test(await readWithChunks(file)), true);
  });
}

for (const file of ['selection.js', 'selection.cjs']) {
  test(`dist/${file} contains the selection code`, async () => {
    assert.equal(SELECTION_CODE_PATTERN.test(await readWithChunks(file)), true);
  });
}

// Typeahead ships in its own entry, and the React root carries it as its default. These names
// only exist in the typeahead unit.
const TYPEAHEAD_CODE_PATTERN =
  /\b(createTypeahead|isTypeaheadCharacter|findPrefixMatch|getMatchPrefix|readItemText)\b/;

for (const file of ['core.js', 'core.cjs']) {
  test(`dist/${file} and its chunks contain no typeahead code`, async () => {
    assert.equal(TYPEAHEAD_CODE_PATTERN.test(await readWithChunks(file)), false);
  });
}

for (const file of ['index.js', 'index.cjs']) {
  test(`dist/${file} carries the typeahead code the React root injects by default`, async () => {
    assert.equal(TYPEAHEAD_CODE_PATTERN.test(await readWithChunks(file)), true);
  });
}

for (const file of ['typeahead.js', 'typeahead.cjs']) {
  test(`dist/${file} contains the typeahead code`, async () => {
    assert.equal(TYPEAHEAD_CODE_PATTERN.test(await readWithChunks(file)), true);
  });
}

// The focus trap ships in its own entry, and the React hook over it in another, so neither the
// core entry nor the React root may carry it. These names only exist in the trap unit.
const TRAP_CODE_PATTERN = /\b(createFocusTrap|getTabbables|createTrapStack)\b/;

const TRAP_SELECTOR_PATTERN = /audio\[controls\]/;

for (const file of ['core.js', 'core.cjs', 'index.js', 'index.cjs']) {
  test(`dist/${file} and its chunks contain no focus trap code`, async () => {
    assert.equal(TRAP_CODE_PATTERN.test(await readWithChunks(file)), false);
  });
}

for (const file of ['trap.js', 'trap.cjs', 'use-focus-trap.js', 'use-focus-trap.cjs']) {
  test(`dist/${file} contains the focus trap code`, async () => {
    assert.equal(TRAP_CODE_PATTERN.test(await readWithChunks(file)), true);
  });
}

// What a bundler keeps when an app imports one export from a built entry. The trap's
// module-level code (its selector list and its stack) must not survive the tree shaking when
// the app imports createKeynav from the core entry, or useKeynav from the root.
const ALONE_IMPORTS = [
  { file: 'core.js', name: 'createKeynav' },
  { file: 'index.js', name: 'useKeynav' },
];

for (const { file, name } of ALONE_IMPORTS) {
  test(`a bundle of ${name} alone from dist/${file} contains no focus trap code`, async () => {
    const { build } = await import('esbuild');
    const { outputFiles } = await build({
      stdin: {
        contents: `import { ${name} } from './${file}'; console.log(${name});`,
        resolveDir: fileURLToPath(new URL('../dist/', import.meta.url)),
      },
      bundle: true,
      format: 'esm',
      write: false,
      logLevel: 'silent',
      external: ['react', 'react-dom'],
    });
    const bundle = outputFiles[0].text;
    assert.equal(TRAP_CODE_PATTERN.test(bundle), false);
    assert.equal(TRAP_SELECTOR_PATTERN.test(bundle), false);
  });
}

// Stories, their docs and Storybook config are development files and must never reach consumers.
const STORY_FILE_PATTERN =
  /(^|\/)(story|stories|\.storybook)(\/|$)|\.stories\.|\.doc\.mdx$/;
const STORY_CODE_PATTERN = /keynav-playground|@storybook\/|storybook/;

test('dist contains no story code', async () => {
  const distUrl = new URL('../dist/', import.meta.url);
  const files = (await readdir(distUrl)).filter((file) => /\.(c?js)$/.test(file));
  assert.notEqual(files.length, 0);
  for (const file of files) {
    const source = await readFile(new URL(file, distUrl), 'utf8');
    assert.equal(STORY_CODE_PATTERN.test(source), false, file);
  }
});

test('npm pack lists no story files', async () => {
  const { stdout } = await execFileAsync('npm', ['pack', '--dry-run', '--json']);
  const [{ files }] = JSON.parse(stdout);
  assert.notEqual(files.length, 0);
  assert.deepEqual(
    files.map(({ path }) => path).filter((path) => STORY_FILE_PATTERN.test(path)),
    [],
  );
});
