import js from '@eslint/js'
import prettier from 'eslint-config-prettier/flat'
import boundaries from 'eslint-plugin-boundaries'
import reactHooks from 'eslint-plugin-react-hooks'
import { reactRefresh } from 'eslint-plugin-react-refresh'
import globals from 'globals'
import { defineConfig, globalIgnores } from 'eslint/config'
import tseslint from 'typescript-eslint'

// Import direction: routes → features → ui-lib / data / stores → lib.
// Each layer lists the layers it may import. Anything not listed is an error.
const layers = {
  app: ['app', 'features', 'ui-lib', 'data', 'stores', 'lib'],
  routes: ['routes', 'app', 'features', 'ui-lib', 'data', 'stores', 'lib'],
  features: ['ui-lib', 'data', 'stores', 'workers', 'lib'],
  'ui-lib': ['ui-lib', 'lib'],
  data: ['data', 'lib'],
  stores: ['stores', 'lib'],
  workers: ['workers', 'lib'],
  mocks: ['mocks', 'data', 'lib'],
  lib: ['lib'],
}

const to = (type, extra) => ({ to: { element: { type, ...extra } } })
const from = (type) => ({ element: { type } })

const palette =
  'slate|gray|zinc|neutral|stone|mauve|olive|mist|taupe|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose'
const rawColours = [
  '#([0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\\b',
  '\\b(rgba?|hsla?|hwb|lab|lch|oklab|oklch)\\(',
  `-(${palette})-[0-9]{2,3}\\b`,
  '\\b(bg|text|border|ring|fill|stroke|from|via|to|outline|shadow|divide|decoration|accent|caret)-(white|black)\\b',
].join('|')
const colourMessage = 'Use a design token from src/styles/theme.css instead of a raw colour.'

export default defineConfig([
  globalIgnores([
    'dist',
    'coverage',
    'src/routeTree.gen.ts',
    'public/mockServiceWorker.js',
    '.playwright-mcp',
    '.tanstack',
    'playwright-report',
    'test-results',
  ]),
  js.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    extends: [tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat.recommended, reactRefresh.configs.vite()],
    plugins: { boundaries },
    languageOptions: { globals: globals.browser },
    settings: {
      'import/resolver': { typescript: { project: './tsconfig.app.json' } },
      'boundaries/include': ['src/**/*'],
      'boundaries/ignore': ['src/main.tsx', 'src/routeTree.gen.ts', 'src/**/*.test.ts'],
      'boundaries/elements': [
        { type: 'features', pattern: 'src/features/*', capture: ['feature'] },
        ...['app', 'routes', 'ui-lib', 'data', 'stores', 'workers', 'mocks', 'lib', 'styles'].map(
          (type) => ({ type, pattern: `src/${type}` }),
        ),
      ],
    },
    rules: {
      'boundaries/no-unknown-files': 'error',
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          message:
            '"{{from.element.type}}" may not import this from "{{to.element.type}}". See the import rules in CLAUDE.md.',
          policies: [
            ...Object.entries(layers).map(([type, allowed]) => ({
              from: from(type),
              allow: to(allowed),
            })),
            // Features are used through their index.ts only
            {
              from: from(['app', 'routes']),
              disallow: to('features', { fileInternalPath: '!index.ts' }),
            },
            // Inside one feature, files may import each other
            {
              from: from('features'),
              allow: to('features', {
                captured: { feature: '{{from.element.captured.feature}}' },
              }),
            },
          ],
        },
      ],
      'no-restricted-syntax': [
        'error',
        { selector: `Literal[value=/${rawColours}/]`, message: colourMessage },
        { selector: `TemplateElement[value.raw=/${rawColours}/]`, message: colourMessage },
      ],
    },
  },
  {
    // Route files and shadcn primitives export more than components by design
    files: ['src/routes/**', 'src/ui-lib/primitives/**'],
    rules: { 'react-refresh/only-export-components': 'off' },
  },
  {
    // Tests of the colour helpers need sample colours, and tests never reach the UI
    files: ['src/**/*.test.ts'],
    rules: { 'no-restricted-syntax': 'off' },
  },
  {
    files: ['src/lib/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [{ regex: '^react(-dom)?(/|$)', message: 'src/lib is pure TypeScript.' }] },
      ],
    },
  },
  { files: ['*.config.{js,ts}', 'tests/**'], languageOptions: { globals: globals.node } },
  // Last, so it can switch off rules that conflict with Prettier
  prettier,
])
