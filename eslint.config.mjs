import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';
import architectureKit from './eslint-plugin-architecture-kit/index.js';

// v1 keeps this Vite template intentionally small. Add typescript-eslint,
// React, and framework-specific configs in the consuming app as needed.
const deepRelativeImportPatterns = [
  '../../*',
  '../../../*',
  '../../../../*',
  '../../../../../*',
  '../../../../../../*',
];

const restrictedImportPatterns = [
  {
    group: deepRelativeImportPatterns,
    message:
      'Relative imports may use at most one ../ segment. Use a configured path alias instead.',
  },
];

const designSystemRestrictedImportPatterns = [
  ...restrictedImportPatterns,
  {
    group: ['@design-system/*'],
    message:
      'Do not import @design-system/* from inside design-system/. Use internal aliases instead.',
  },
  {
    group: [
      'enums',
      'types',
      'tokens',
      'themes',
      'styles',
      'recipes',
      'components',
      'fonts',
      'utils',
    ],
    message:
      'Do not import design-system root barrels internally. Use a specific module path.',
  },
];

export default defineConfig([
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      parser: tseslint.parser,
    },
  },
  {
    files: ['**/*.{js,jsx,ts,tsx,mjs,cjs}'],
    plugins: {
      'architecture-kit': architectureKit,
    },
    rules: {
      quotes: ['error', 'single', { avoidEscape: true }],
      'jsx-quotes': ['error', 'prefer-single'],
      'architecture-kit/no-types-in-unit-impl': 'error',
      'architecture-kit/no-helpers-in-unit-impl': 'error',
      'architecture-kit/no-as-const-config': 'error',
      'architecture-kit/no-runtime-in-types-file': 'error',
      'no-restricted-imports': [
        'error',
        {
          patterns: restrictedImportPatterns,
        },
      ],
    },
  },
  {
    files: ['design-system/**/*.{js,jsx,ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: designSystemRestrictedImportPatterns,
        },
      ],
    },
  },
]);
