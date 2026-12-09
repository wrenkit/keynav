#!/usr/bin/env node
/**
 * Scaffold a compliant Architecture Kit unit folder.
 *
 * Usage:
 *   node scripts/new-unit.mjs --layer widgets --category home --name HeroSection --ui
 *   node scripts/new-unit.mjs --layer shared --category context --name ThemeContext --non-ui
 *   node scripts/new-unit.mjs --layer design-system --category recipes --name button --style vanilla-extract
 */
import { mkdir, readFile, writeFile, access } from 'node:fs/promises';
import { constants as fsConstants } from 'node:fs';
import path from 'node:path';

async function exists(filePath) {
  try {
    await access(filePath, fsConstants.F_OK);
    return true;
  } catch {
    return false;
  }
}

function parseArgs(argv) {
  const args = {
    ui: false,
    nonUi: false,
    style: null,
    layer: null,
    category: null,
    name: null,
    force: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const flag = argv[i];
    if (['--layer', '--category', '--name', '--style'].includes(flag)) {
      args[flag.slice(2)] = argv[++i];
    } else if (flag === '--ui') args.ui = true;
    else if (flag === '--non-ui') args.nonUi = true;
    else if (flag === '--force') args.force = true;
    else if (flag === '--help' || flag === '-h') args.help = true;
    else throw new Error(`Unknown flag: ${flag}`);
  }

  return args;
}

async function readKitMeta(root) {
  const metaPath = path.join(root, '.architecture-kit.json');
  if (!(await exists(metaPath))) return null;
  return JSON.parse(await readFile(metaPath, 'utf8'));
}

function resolvePrefix(template) {
  if (template === 'next-app-ts') return '';
  return 'src';
}

function styleFileName(name, style) {
  if (style === 'vanilla-extract') return `${name}.css.ts`;
  if (style === 'css-modules') return `${name}.module.css`;
  if (style === 'css-in-js' || style === 'style-sheet') return 'styles.ts';
  return null;
}

async function writeIfNeeded(filePath, content, force) {
  if (!force && (await exists(filePath))) {
    console.warn(`skipped existing ${filePath}`);
    return;
  }
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, content);
}

async function ensureCategoryIndex(categoryDir, unitName, force) {
  const indexPath = path.join(categoryDir, 'index.ts');
  const line = `export * from './${unitName}';\n`;
  if (await exists(indexPath)) {
    const current = await readFile(indexPath, 'utf8');
    if (!current.includes(`'./${unitName}'`) && !current.includes(`"./${unitName}"`)) {
      await writeFile(indexPath, `${current.trimEnd()}\n${line}`);
    }
    return;
  }
  await writeIfNeeded(indexPath, line, force);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log(
      `Usage: npm run new:unit -- --layer <layer> --category <category> --name <Name> [--ui|--non-ui] [--style <mode>]`,
    );
    return 0;
  }

  if (!args.layer || !args.name) {
    throw new Error('--layer and --name are required');
  }

  const root = process.cwd();
  const meta = await readKitMeta(root);
  const template = meta?.template ?? 'next-app-ts';
  const styling = args.style ?? meta?.styling ?? 'vanilla-extract';
  const prefix = resolvePrefix(template);
  const isRecipe = args.layer === 'design-system' && args.category === 'recipes';
  const isUi = args.nonUi ? false : args.ui || (!isRecipe && /^[A-Z]/.test(args.name));

  const parts = [root];
  if (prefix) parts.push(prefix);
  parts.push(args.layer);
  if (args.category) parts.push(args.category);
  parts.push(args.name);
  const unitDir = path.join(...parts);

  const files = [];

  if (isRecipe) {
    const styleName = styleFileName(args.name, styling) ?? `${args.name}.css.ts`;
    files.push([
      path.join(unitDir, styleName),
      `export const ${args.name.replace(/-([a-z])/gu, (_, c) => c.toUpperCase())}Recipe = {};\n`,
    ]);
    files.push([
      path.join(unitDir, 'index.ts'),
      `export * from './${styleName.replace(/\.ts$/u, '')}';\n`,
    ]);
  } else if (isUi) {
    files.push([
      path.join(unitDir, `${args.name}.tsx`),
      `import type { ${args.name}Props } from './types';\n\nexport function ${args.name}(_props: ${args.name}Props) {\n  return <div />;\n}\n`,
    ]);
    files.push([
      path.join(unitDir, `${args.name}.fallback.tsx`),
      `export function ${args.name}Fallback() {\n  return <div />;\n}\n`,
    ]);
    files.push([
      path.join(unitDir, 'types.ts'),
      `export type ${args.name}Props = {\n  title?: string;\n};\n`,
    ]);
    const style = styleFileName(args.name, styling);
    if (style === `${args.name}.css.ts`) {
      files.push([path.join(unitDir, style), `export const root = {};\n`]);
    } else if (style === `${args.name}.module.css`) {
      files.push([path.join(unitDir, style), `.root {}\n`]);
    } else if (style === 'styles.ts') {
      files.push([
        path.join(unitDir, style),
        `import { StyleSheet } from 'react-native';\n\nexport const styles = StyleSheet.create({\n  root: {},\n});\n`,
      ]);
    }
    files.push([
      path.join(unitDir, 'index.ts'),
      `export { ${args.name} } from './${args.name}';\nexport { ${args.name}Fallback } from './${args.name}.fallback';\nexport type { ${args.name}Props } from './types';\n`,
    ]);
  } else {
    files.push([
      path.join(unitDir, `${args.name}.tsx`),
      `export function ${args.name}() {\n  return null;\n}\n`,
    ]);
    files.push([
      path.join(unitDir, 'unit.meta.json'),
      `${JSON.stringify({ ui: false }, null, 2)}\n`,
    ]);
    files.push([
      path.join(unitDir, 'index.ts'),
      `export { ${args.name} } from './${args.name}';\n`,
    ]);
  }

  for (const [filePath, content] of files) {
    await writeIfNeeded(filePath, content, args.force);
  }

  if (args.category) {
    const categoryDir = path.dirname(unitDir);
    await ensureCategoryIndex(categoryDir, args.name, args.force);
  }

  console.log(`Created unit at ${path.relative(root, unitDir)}`);
  return 0;
}

try {
  process.exit(await main());
} catch (error) {
  console.error(`error: ${error.message}`);
  process.exit(1);
}
