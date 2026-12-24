// Strict ESLint: typescript-eslint "strict" and "stylistic" presets with type checking, recommended
// Svelte rules, size limits that keep code split into
// small readable pieces, plus a few consistency rules. Formatting is left to Prettier.
import js from '@eslint/js'
import prettier from 'eslint-config-prettier'
import svelte from 'eslint-plugin-svelte'
import globals from 'globals'
import { defineConfig } from 'eslint/config'
import ts from 'typescript-eslint'

export default defineConfig(
  {
    // shadcn-svelte code stays as its CLI writes it.
    ignores: [
      '**/build',
      '**/.svelte-kit',
      '**/coverage',
      '**/target',
      '**/src-tauri/gen',
      'packages/ui/src/components/ui',
      'packages/ui/src/hooks',
      'packages/ui/src/lib/utils.ts',
    ],
  },
  js.configs.recommended,
  ts.configs.strictTypeChecked,
  ts.configs.stylisticTypeChecked,
  svelte.configs.recommended,
  prettier,
  svelte.configs.prettier,
  {
    languageOptions: {
      globals: { ...globals.node },
      parserOptions: {
        // Each package has its own tsconfig.json; the root one only types the config files.
        projectService: true,
        extraFileExtensions: ['.svelte'],
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    files: ['**/*.svelte', '**/*.svelte.ts'],
    languageOptions: { parserOptions: { parser: ts.parser } },
  },
  {
    rules: {
      eqeqeq: 'error',
      'no-console': 'error',
      'no-param-reassign': 'error',
      'no-implicit-coercion': 'error',
      'object-shorthand': 'error',
      'prefer-template': 'error',
      'no-else-return': 'error',
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/consistent-type-definitions': ['error', 'type'],
      '@typescript-eslint/no-confusing-void-expression': ['error', { ignoreArrowShorthand: true }],
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
      '@typescript-eslint/no-shadow': 'error',
      'svelte/block-lang': ['error', { script: 'ts' }],
      'svelte/button-has-type': 'error',
      'svelte/require-each-key': 'error',
      'svelte/no-target-blank': 'error',
      'svelte/no-useless-mustaches': 'error',
      'svelte/prefer-class-directive': 'error',
      'svelte/prefer-style-directive': 'error',
      'svelte/shorthand-attribute': 'error',
      'svelte/shorthand-directive': 'error',
      'svelte/spaced-html-comment': 'error',
    },
  },
  {
    // Size and shape: a function does one thing, a file one subject.
    rules: {
      'max-depth': ['error', 3],
      'max-params': ['error', 4],
      'max-lines-per-function': ['error', { max: 60, skipBlankLines: true, skipComments: true }],
      'max-lines': ['error', { max: 400, skipBlankLines: true, skipComments: true }],
      'no-nested-ternary': 'error',
      // Whole words: no single letter but coordinates (x, y) and the loop index (i). Domain words are receipt,
      // donation, taxYear, box and claim: no shorthand for them either.
      'id-length': ['error', { min: 2, exceptions: ['x', 'y', 'i', '_'], properties: 'never' }],
      'id-denylist': [
        'error',
        ...['cfg', 'conf', 'config_', 'img', 'msg', 'el', 'elem', 'evt', 'ev', 'res', 'req', 'btn', 'tmp', 'val'],
        ...[
          'idx',
          'cnt',
          'cur',
          'buf',
          'num',
          'opts',
          'fmt',
          'pct',
          'cb',
          'fn',
          'amt',
          'qty',
          'pwd',
          'pw',
          'pass',
          'iv',
        ],
        ...['rcpt', 'rec', 'don', 'dnt', 'yr', 'ty', 'bx', 'clm'],
      ],
    },
  },
  {
    // Shared packages never depend on an app, nor on each other: the apps put them together.
    files: ['packages/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['@letatmedoit/*', '**/apps/**'], message: 'A shared package imports no app nor other package.' },
          ],
        },
      ],
    },
  },
  {
    // core is pure logic, run by Node in the tests: no browser, no Tauri.
    files: ['packages/core/**'],
    languageOptions: { globals: { ...globals.node } },
  },
  {
    // Tests: non-null assertions skip checks that add nothing, and Svelte component exports are
    // typed `any` when seen from a .ts file. Size limits would only split describe blocks.
    files: ['**/*.test.ts'],
    rules: {
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/no-unsafe-call': 'off',
      'max-lines': 'off',
      'max-lines-per-function': 'off',
      'max-params': 'off',
    },
  },
)
