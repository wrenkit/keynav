#!/usr/bin/env node
/**
 * Architecture Kit — unit-structure gate.
 * Exit 0 = clean; exit 1 = violations.
 *
 * Usage:
 *   node scripts/check-unit-structure.mjs [--root <dir>] [--config <path>] [--format text|json] [--changed] [paths...]
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function parseArgs(argv) {
  const args = {
    root: process.cwd(),
    config: null,
    format: 'text',
    changed: false,
    paths: [],
  };

  for (let i = 0; i < argv.length; i += 1) {
    const flag = argv[i];
    if (flag === '--root') {
      args.root = path.resolve(argv[++i] ?? '');
    } else if (flag === '--config') {
      args.config = path.resolve(argv[++i] ?? '');
    } else if (flag === '--format') {
      args.format = argv[++i] ?? 'text';
    } else if (flag === '--changed') {
      args.changed = true;
    } else if (flag === '--help' || flag === '-h') {
      args.help = true;
    } else if (flag.startsWith('-')) {
      throw new Error(`Unknown flag: ${flag}`);
    } else {
      args.paths.push(path.resolve(args.root, flag));
    }
  }

  return args;
}

function loadJson(filePath) {
  return JSON.parse(readFileSync(filePath, 'utf8'));
}

function resolveConfigPath(root, explicit) {
  if (explicit && existsSync(explicit)) return explicit;
  const candidates = [
    path.join(root, 'unit-structure.config.json'),
    path.join(root, 'scripts/unit-structure.config.json'),
    path.join(__dirname, '../unit-structure.config.json'),
    path.join(__dirname, 'unit-structure.config.json'),
  ];
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  throw new Error('unit-structure.config.json not found');
}

function toPosix(filePath) {
  return filePath.split(path.sep).join('/');
}

function matchGlob(relPosix, glob) {
  const escaped = glob
    .replace(/[.+^${}()|[\]\\]/g, '\\$&')
    .replace(/\*\*/g, '::DS::')
    .replace(/\*/g, '[^/]*')
    .replace(/::DS::/g, '.*');
  return new RegExp(`^${escaped}$`).test(relPosix);
}

function isIgnored(relPosix, ignoreGlobs) {
  return ignoreGlobs.some((glob) => matchGlob(relPosix, glob));
}

function readKitMetadata(root) {
  const metaPath = path.join(root, '.architecture-kit.json');
  if (!existsSync(metaPath)) return null;
  try {
    return loadJson(metaPath);
  } catch {
    return null;
  }
}

function resolveLayerRoots(root, config, templateId) {
  const templateRoots =
    config.templateRoots?.[templateId] ?? config.templateRoots?.['next-app-ts'];
  if (!templateRoots) return [root];

  const roots = [];
  const prefix = templateRoots.prefix ? path.join(root, templateRoots.prefix) : root;
  for (const layer of templateRoots.layers ?? []) {
    const layerPath = path.join(prefix, layer);
    if (existsSync(layerPath)) roots.push(layerPath);
  }
  for (const extra of templateRoots.extraScan ?? []) {
    const extraPath = path.join(root, extra);
    if (existsSync(extraPath)) roots.push(extraPath);
  }
  return roots;
}

function walkFiles(dir, files = []) {
  if (!existsSync(dir)) return files;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === '.git') continue;
      walkFiles(full, files);
    } else if (entry.isFile()) {
      files.push(full);
    }
  }
  return files;
}

function walkDirs(dir, dirs = []) {
  if (!existsSync(dir)) return dirs;
  dirs.push(dir);
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    if (entry.name === 'node_modules' || entry.name === '.git') continue;
    walkDirs(path.join(dir, entry.name), dirs);
  }
  return dirs;
}

function unitMeta(dir) {
  const metaPath = path.join(dir, 'unit.meta.json');
  if (!existsSync(metaPath)) return null;
  try {
    return loadJson(metaPath);
  } catch {
    return null;
  }
}

function listExactFiles(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name);
}

function hasExactFile(dir, fileName) {
  return listExactFiles(dir).includes(fileName);
}

function isAppShellFile(relPosix, fileName) {
  if (
    !['App.tsx', 'App.ts', 'main.tsx', 'main.ts', 'index.tsx', 'index.ts'].includes(
      fileName,
    )
  ) {
    return false;
  }
  return (
    relPosix === `app/${fileName}` ||
    relPosix === `src/app/${fileName}` ||
    relPosix === fileName
  );
}

function isPascalCaseName(name) {
  return /^[A-Z][A-Za-z0-9]*$/.test(name);
}

function stripExt(fileName) {
  return fileName.replace(/\.(tsx|ts|jsx|js|css\.ts|module\.css|styles\.ts)$/u, '');
}

function baseNameWithoutStyle(fileName) {
  if (fileName.endsWith('.css.ts')) return fileName.slice(0, -'.css.ts'.length);
  if (fileName.endsWith('.module.css')) return fileName.slice(0, -'.module.css'.length);
  if (fileName.endsWith('.styles.ts')) return fileName.slice(0, -'.styles.ts'.length);
  if (fileName.endsWith('.fallback.tsx'))
    return fileName.slice(0, -'.fallback.tsx'.length);
  if (fileName.endsWith('.fallback.ts'))
    return fileName.slice(0, -'.fallback.ts'.length);
  return path.parse(fileName).name;
}

function isStyleOrComponentLoose(fileName, config) {
  if (config.routeFileNames.includes(fileName)) return false;
  if (config.allowedUnitLocalFiles.includes(fileName)) return false;
  if (fileName.endsWith('.fallback.tsx') || fileName.endsWith('.fallback.ts')) {
    return isPascalCaseName(baseNameWithoutStyle(fileName));
  }
  if (fileName.endsWith('.tsx') || fileName.endsWith('.jsx')) {
    return isPascalCaseName(path.parse(fileName).name);
  }
  for (const suffix of config.styleFileSuffixes) {
    if (fileName.endsWith(suffix)) {
      const base = baseNameWithoutStyle(fileName);
      return isPascalCaseName(base) || /^[a-z][a-z0-9-]*$/.test(base);
    }
  }
  return false;
}

function looksLikeSharedLoose(fileName, config) {
  if (config.allowedUnitLocalFiles.includes(fileName)) return false;
  if (fileName === 'unit.meta.json') return false;
  return /\.(ts|tsx|js|jsx|css\.ts|module\.css)$/u.test(fileName);
}

function pathMatchesAny(relPosix, globs) {
  return (globs ?? []).some((glob) => matchGlob(relPosix, glob));
}

function readText(filePath) {
  return readFileSync(filePath, 'utf8');
}

function lineOfMatch(source, index) {
  if (index < 0) return 1;
  return source.slice(0, index).split(/\r?\n/u).length;
}

function hasJsxComponentHeuristic(source) {
  if (/return\s*\([\s\S]*?</u.test(source)) return true;
  if (/return\s+</u.test(source)) return true;
  if (/:\s*React\.(FC|ReactNode|JSX\.Element)/u.test(source)) return true;
  if (
    /from ['"]react-native['"]/u.test(source) &&
    /export\s+(function|const)\s+[A-Z]/u.test(source)
  ) {
    return true;
  }
  return /export\s+(default\s+)?function\s+[A-Z][A-Za-z0-9]*\s*\([^)]*\)\s*\{[\s\S]*?</u.test(
    source,
  );
}

function collectChangedPaths(root) {
  const result = spawnSync(
    'git',
    ['diff', '--name-only', '--diff-filter=ACMR', 'HEAD'],
    {
      cwd: root,
      encoding: 'utf8',
    },
  );
  if (result.status !== 0) return [];
  return result.stdout
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((rel) => path.join(root, rel));
}

function createViolation(ruleId, filePath, root, message, line) {
  const rel = toPosix(path.relative(root, filePath));
  return {
    ruleId,
    file: rel,
    line: line ?? null,
    message,
  };
}

function checkFileAst(filePath, root, config, violations) {
  const rel = toPosix(path.relative(root, filePath));
  if (isIgnored(rel, config.ignore)) return;

  const base = path.basename(filePath);
  const source = readText(filePath);

  if (config.rules['as-const-config'] && /\bas\s+const\b/u.test(source)) {
    const allowComment = config.asConstAllowComment;
    const allowedByComment = allowComment && source.includes(allowComment);
    const allowedByPath = pathMatchesAny(rel, config.asConstAllowPathGlobs);
    if (!allowedByComment && !allowedByPath) {
      const match = source.match(/\bas\s+const\b/u);
      const index = match ? source.indexOf(match[0]) : 0;
      violations.push(
        createViolation(
          'as-const-config',
          filePath,
          root,
          'Ban `as const` on config/token/mode object or array literals',
          lineOfMatch(source, index),
        ),
      );
    }
  }

  if (config.rules['const-in-types'] && base === 'types.ts') {
    const runtimeConst = /^(export\s+)?(const|let|var|function|class)\b/gmu;
    let match;
    while ((match = runtimeConst.exec(source))) {
      // Allow import statements and type-only exports already filtered by regex.
      violations.push(
        createViolation(
          'const-in-types',
          filePath,
          root,
          'types.ts may only contain types/interfaces/type re-exports — move runtime values to constants.ts',
          lineOfMatch(source, match.index),
        ),
      );
    }
  }

  if (!config.rules['kinds-in-impl']) return;

  const parent = path.basename(path.dirname(filePath));
  const name = path.parse(base).name;
  const isUnitImpl =
    (base.endsWith('.tsx') || base.endsWith('.ts')) &&
    !base.endsWith('.fallback.tsx') &&
    !config.allowedUnitLocalFiles.includes(base) &&
    isPascalCaseName(name) &&
    parent === name &&
    hasExactFile(path.dirname(filePath), base);

  if (!isUnitImpl) return;

  const typeDecl = /^(export\s+)?(type|interface)\b/gmu;
  let typeMatch;
  while ((typeMatch = typeDecl.exec(source))) {
    violations.push(
      createViolation(
        'kinds-in-impl',
        filePath,
        root,
        `Move type/interface declarations out of ${base} into types.ts`,
        lineOfMatch(source, typeMatch.index),
      ),
    );
  }

  const isAllowedCompanion = (fnName) => {
    if (fnName === name || fnName === `${name}Fallback`) return true;
    if (fnName === `${name}Provider` || fnName.endsWith('Provider')) return true;
    if (/^use[A-Z]/u.test(fnName)) return true;
    return false;
  };

  // Top-level helper functions that are not the unit component / provider / hook.
  const fnRe = /^export\s+function\s+([A-Za-z0-9_]+)/gmu;
  let fnMatch;
  while ((fnMatch = fnRe.exec(source))) {
    const fnName = fnMatch[1];
    if (!isAllowedCompanion(fnName)) {
      violations.push(
        createViolation(
          'kinds-in-impl',
          filePath,
          root,
          `Move helper function ${fnName} out of ${base} into utils.ts`,
          lineOfMatch(source, fnMatch.index),
        ),
      );
    }
  }

  const localFnRe = /^function\s+([A-Za-z0-9_]+)/gmu;
  while ((fnMatch = localFnRe.exec(source))) {
    const fnName = fnMatch[1];
    if (!isAllowedCompanion(fnName)) {
      violations.push(
        createViolation(
          'kinds-in-impl',
          filePath,
          root,
          `Move helper function ${fnName} out of ${base} into utils.ts`,
          lineOfMatch(source, fnMatch.index),
        ),
      );
    }
  }
}

function isUnder(child, parent) {
  const rel = path.relative(parent, child);
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}

function checkStructure(root, config, scanRoots, focusPaths, violations) {
  const focusSet =
    focusPaths.length > 0
      ? new Set(
          focusPaths.flatMap((focus) => {
            if (!existsSync(focus)) return [];
            if (statSync(focus).isDirectory()) return walkFiles(focus);
            return [focus];
          }),
        )
      : null;

  for (const scanRoot of scanRoots) {
    const dirs = walkDirs(scanRoot);
    for (const dir of dirs) {
      const relDir = toPosix(path.relative(root, dir));
      if (relDir && isIgnored(`${relDir}/**`, config.ignore)) continue;

      const entries = readdirSync(dir, { withFileTypes: true });
      const files = entries.filter((e) => e.isFile()).map((e) => e.name);
      const subdirs = entries.filter((e) => e.isDirectory()).map((e) => e.name);
      const dirName = path.basename(dir);

      // recipes-as-units
      if (
        config.rules['recipes-as-units'] &&
        (relDir === 'design-system/recipes' ||
          relDir.endsWith('/design-system/recipes') ||
          relDir === 'src/design-system/recipes')
      ) {
        for (const fileName of files) {
          if (fileName === 'index.ts' || fileName === 'index.tsx') continue;
          if (
            fileName.endsWith('.css.ts') ||
            fileName.endsWith('.ts') ||
            fileName.endsWith('.tsx')
          ) {
            const full = path.join(dir, fileName);
            if (focusSet && ![...focusSet].some((f) => isUnder(f, dir) || f === full))
              continue;
            violations.push(
              createViolation(
                'recipes-as-units',
                full,
                root,
                'Recipes must be folder units (recipes/button/button.css.ts + index.ts), not flat files',
              ),
            );
          }
        }
      }

      // shared-flat-files: shared/<category>/*.ts loose (not index / unit locals inside a unit)
      if (config.rules['shared-flat-files']) {
        const parts = relDir.split('/').filter(Boolean);
        const sharedIdx = parts.indexOf('shared');
        if (sharedIdx >= 0 && parts.length === sharedIdx + 2) {
          for (const fileName of files) {
            if (!looksLikeSharedLoose(fileName, config)) continue;
            if (fileName === 'index.ts' || fileName === 'index.tsx') continue;
            const full = path.join(dir, fileName);
            if (focusSet && !focusSet.has(full)) continue;
            violations.push(
              createViolation(
                'shared-flat-files',
                full,
                root,
                'Under shared/<category>/ only unit folders + category index.ts are allowed',
              ),
            );
          }
        }
      }

      // flat-unit
      if (config.rules['flat-unit']) {
        for (const fileName of files) {
          if (!isStyleOrComponentLoose(fileName, config)) continue;
          const unitBase = baseNameWithoutStyle(fileName);
          if (dirName === unitBase) continue;
          const full = path.join(dir, fileName);
          const relFile = toPosix(path.relative(root, full));
          if (isAppShellFile(relFile, fileName)) continue;
          if (
            focusSet &&
            !focusSet.has(full) &&
            ![...focusSet].some((f) => isUnder(f, dir))
          ) {
            if (focusSet) continue;
          }
          violations.push(
            createViolation(
              'flat-unit',
              full,
              root,
              `Flat unit file — move to ${unitBase}/${fileName}`,
            ),
          );
        }

        // camelCase helper .ts files sitting beside unit folders (e.g. loadSession.ts)
        for (const fileName of files) {
          if (!/^[a-z][A-Za-z0-9]*\.ts$/u.test(fileName)) continue;
          if (config.allowedUnitLocalFiles.includes(fileName)) continue;
          if (fileName === 'index.ts') continue;
          const full = path.join(dir, fileName);
          if (focusSet && !focusSet.has(full)) continue;
          // Only flag when directory also has unit-like siblings or is a known layer category
          const hasUnitSibling = subdirs.some((sub) => {
            const candidate = path.join(dir, sub, `${sub}.tsx`);
            const candidateTs = path.join(dir, sub, `${sub}.ts`);
            return existsSync(candidate) || existsSync(candidateTs);
          });
          const isEntityOrFeatureCategory =
            /\/(entities|features|widgets|screens)\//u.test(`/${relDir}/`);
          if (hasUnitSibling || isEntityOrFeatureCategory || subdirs.includes('data')) {
            violations.push(
              createViolation(
                'flat-unit',
                full,
                root,
                `Flat helper file — move into a unit folder or utils.ts`,
              ),
            );
          }
        }
      }

      // Unit detection: dir contains exact DirName.tsx / DirName.ts (case-sensitive)
      const implTsxName = `${dirName}.tsx`;
      const implTsName = `${dirName}.ts`;
      const hasImpl = hasExactFile(dir, implTsxName) || hasExactFile(dir, implTsName);
      const implTsx = path.join(dir, implTsxName);
      const isUnit = hasImpl || Boolean(unitMeta(dir));

      if (isUnit && config.rules['missing-index']) {
        const hasIndex =
          hasExactFile(dir, 'index.ts') || hasExactFile(dir, 'index.tsx');
        if (!hasIndex) {
          if (!focusSet || [...focusSet].some((f) => isUnder(f, dir))) {
            violations.push(
              createViolation(
                'missing-index',
                dir,
                root,
                'Unit directory must include index.ts',
              ),
            );
          }
        }
      }

      if (
        isUnit &&
        config.rules['missing-fallback'] &&
        hasExactFile(dir, implTsxName)
      ) {
        const meta = unitMeta(dir);
        const nonUi =
          meta?.ui === false ||
          meta?.nonUi === true ||
          pathMatchesAny(relDir, config.nonUiPathGlobs);
        if (!nonUi) {
          const source = readText(implTsx);
          if (hasJsxComponentHeuristic(source)) {
            const fallback = path.join(dir, `${dirName}.fallback.tsx`);
            if (!existsSync(fallback)) {
              if (!focusSet || [...focusSet].some((f) => isUnder(f, dir))) {
                violations.push(
                  createViolation(
                    'missing-fallback',
                    implTsx,
                    root,
                    `UI unit requires ${dirName}.fallback.tsx (or unit.meta.json { "ui": false })`,
                  ),
                );
              }
            }
          }
        }
      }

      // Category index: directories under layer that contain only subdirs (unit folders) need index.ts
      if (config.rules['missing-index'] && subdirs.length > 0 && !isUnit) {
        const looksLikeCategory = subdirs.some((sub) => {
          const subPath = path.join(dir, sub);
          return (
            existsSync(path.join(subPath, `${sub}.tsx`)) ||
            existsSync(path.join(subPath, `${sub}.ts`)) ||
            existsSync(path.join(subPath, 'index.ts'))
          );
        });
        if (looksLikeCategory) {
          const hasIndex =
            existsSync(path.join(dir, 'index.ts')) ||
            existsSync(path.join(dir, 'index.tsx'));
          if (!hasIndex) {
            if (!focusSet || [...focusSet].some((f) => isUnder(f, dir))) {
              violations.push(
                createViolation(
                  'missing-index',
                  dir,
                  root,
                  'Category directory must include index.ts',
                ),
              );
            }
          }
        }
      }
    }

    // AST checks on files under scan root
    for (const file of walkFiles(scanRoot)) {
      if (focusSet && !focusSet.has(file)) continue;
      const ext = path.extname(file);
      if (!['.ts', '.tsx', '.js', '.jsx'].includes(ext) && !file.endsWith('.css.ts'))
        continue;
      checkFileAst(file, root, config, violations);
    }
  }
}

function printText(violations) {
  for (const violation of violations) {
    const loc = violation.line ? `${violation.file}:${violation.line}` : violation.file;
    console.log(`${violation.ruleId} ${loc} ${violation.message}`);
  }
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log(
      `Usage: node scripts/check-unit-structure.mjs [--root <dir>] [--config <path>] [--format text|json] [--changed] [paths...]`,
    );
    return 0;
  }

  const root = args.root;
  const configPath = resolveConfigPath(root, args.config);
  const config = loadJson(configPath);
  const metadata = readKitMetadata(root);
  const templateId = metadata?.template ?? 'next-app-ts';
  const scanRoots = resolveLayerRoots(root, config, templateId);

  let focusPaths = args.paths;
  if (args.changed) {
    focusPaths = [...focusPaths, ...collectChangedPaths(root)];
  }

  const violations = [];
  checkStructure(root, config, scanRoots, focusPaths, violations);

  // Deduplicate
  const seen = new Set();
  const unique = [];
  for (const violation of violations) {
    const key = `${violation.ruleId}|${violation.file}|${violation.line}|${violation.message}`;
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(violation);
  }

  if (args.format === 'json') {
    console.log(
      JSON.stringify({ ok: unique.length === 0, violations: unique }, null, 2),
    );
  } else {
    printText(unique);
    if (unique.length === 0) {
      console.log('ok unit-structure');
    } else {
      console.error(`fail unit-structure (${unique.length} violation(s))`);
    }
  }

  return unique.length === 0 ? 0 : 1;
}

try {
  process.exit(main());
} catch (error) {
  console.error(`error: ${error.message}`);
  process.exit(2);
}
