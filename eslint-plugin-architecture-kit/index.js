/**
 * Local ESLint plugin — Architecture Kit unit-structure rules (editor DX).
 * Folder/FS rules stay in scripts/check-unit-structure.mjs.
 */

function isUnitImplFile(filename) {
  if (!filename) return false;
  const normalized = filename.replace(/\\/g, '/');
  const parts = normalized.split('/');
  const base = parts[parts.length - 1] ?? '';
  if (base.endsWith('.fallback.tsx') || base.endsWith('.fallback.ts')) return false;
  if (!(base.endsWith('.tsx') || base.endsWith('.ts'))) return false;
  const name = base.replace(/\.(tsx|ts)$/u, '');
  if (!/^[A-Z][A-Za-z0-9]*$/u.test(name)) return false;
  const parent = parts[parts.length - 2] ?? '';
  return parent === name;
}

function isTypesFile(filename) {
  if (!filename) return false;
  return filename.replace(/\\/g, '/').endsWith('/types.ts');
}

const noTypesInUnitImpl = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow type/interface declarations in unit implementation files',
    },
    schema: [],
    messages: {
      noTypes:
        'Move type/interface declarations into types.ts (architecture-kit/no-types-in-unit-impl)',
    },
  },
  create(context) {
    if (!isUnitImplFile(context.filename)) return {};
    return {
      TSTypeAliasDeclaration(node) {
        context.report({ node, messageId: 'noTypes' });
      },
      TSInterfaceDeclaration(node) {
        context.report({ node, messageId: 'noTypes' });
      },
    };
  },
};

const noHelpersInUnitImpl = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow helper functions in unit implementation files',
    },
    schema: [],
    messages: {
      noHelpers:
        'Move helper functions into utils.ts (architecture-kit/no-helpers-in-unit-impl)',
    },
  },
  create(context) {
    const filename = context.filename;
    if (!isUnitImplFile(filename)) return {};
    const base = filename.replace(/\\/g, '/').split('/').pop() ?? '';
    const unitName = base.replace(/\.(tsx|ts)$/u, '');

    return {
      FunctionDeclaration(node) {
        if (!node.id?.name) return;
        if (node.id.name === unitName || node.id.name === `${unitName}Fallback`) return;
        if (
          node.parent?.type !== 'Program' &&
          node.parent?.type !== 'ExportNamedDeclaration'
        ) {
          return;
        }
        context.report({ node, messageId: 'noHelpers' });
      },
    };
  },
};

const noAsConstConfig = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow as const on object/array literals',
    },
    schema: [],
    messages: {
      noAsConst:
        'Do not use `as const` on config/token objects (architecture-kit/no-as-const-config)',
    },
  },
  create(context) {
    const source = context.sourceCode ?? context.getSourceCode();
    return {
      TSAsExpression(node) {
        if (node.typeAnnotation?.type !== 'TSTypeReference') {
          // `as const` is TSTypeReference to `const` in some parsers; also handle literal type
        }
        const text = source.getText(node.typeAnnotation);
        if (text === 'const') {
          const comments = source.getCommentsBefore(node);
          const allowed = comments.some((c) =>
            c.value.includes('architecture-kit-allow-as-const'),
          );
          if (!allowed) {
            context.report({ node, messageId: 'noAsConst' });
          }
        }
      },
    };
  },
};

const noRuntimeInTypesFile = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow runtime values in types.ts',
    },
    schema: [],
    messages: {
      noRuntime:
        'types.ts may only contain types — move runtime values to constants.ts',
    },
  },
  create(context) {
    if (!isTypesFile(context.filename)) return {};
    return {
      VariableDeclaration(node) {
        context.report({ node, messageId: 'noRuntime' });
      },
      FunctionDeclaration(node) {
        context.report({ node, messageId: 'noRuntime' });
      },
      ClassDeclaration(node) {
        context.report({ node, messageId: 'noRuntime' });
      },
    };
  },
};

const plugin = {
  meta: {
    name: 'architecture-kit',
    version: '0.1.0',
  },
  rules: {
    'no-types-in-unit-impl': noTypesInUnitImpl,
    'no-helpers-in-unit-impl': noHelpersInUnitImpl,
    'no-as-const-config': noAsConstConfig,
    'no-runtime-in-types-file': noRuntimeInTypesFile,
  },
};

export default plugin;
