// Imports every public subpath from the built package (through the exports map, in ESM and CJS)
// and checks the expected export names and enum values. Run after `npm run build`.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { readdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import test from 'node:test';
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
    files: 'keys',
    client: false,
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
