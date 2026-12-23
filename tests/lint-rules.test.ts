import { ESLint } from 'eslint'
import tseslint from 'typescript-eslint'
import { describe, expect, it } from 'vitest'

// The rules in eslint.config.js protect the architecture. A small config mistake could
// switch them off without anyone noticing, so check that they really report problems.
const eslint = new ESLint({
  // The linted files don't exist on disk, so type-aware rules can't run on them
  overrideConfig: [
    { files: ['**/*.{ts,tsx}'], ...tseslint.configs.disableTypeChecked },
    { files: ['**/*.{ts,tsx}'], languageOptions: { parserOptions: { projectService: false } } },
  ],
})

async function brokenRules(filePath: string, code: string) {
  const [result] = await eslint.lintText(code, { filePath })
  return result?.messages.map((message) => message.ruleId) ?? []
}

const importing = (path: string) => `import * as x from '${path}'\nexport const y = x\n`

describe('import boundaries', () => {
  it.each([
    ['src/lib/a.ts', '@/ui-lib/utils'],
    ['src/lib/a.ts', '../ui-lib/utils'],
    ['src/ui-lib/a.ts', '@/app/router'],
    ['src/stores/a.ts', '@/ui-lib/utils'],
    ['src/features/watchlist/a.ts', '@/routes/index'],
  ])('%s may not import %s', async (file, path) => {
    expect(await brokenRules(file, importing(path))).toContain('boundaries/dependencies')
  })

  it.each([
    ['src/features/watchlist/a.ts', '@/ui-lib/utils'],
    ['src/routes/a.ts', '@/ui-lib/utils'],
    ['src/ui-lib/common/a.ts', '@/ui-lib/utils'],
  ])('%s may import %s', async (file, path) => {
    expect(await brokenRules(file, importing(path))).toEqual([])
  })

  it('keeps React out of src/lib', async () => {
    expect(await brokenRules('src/lib/a.ts', importing('react'))).toContain('no-restricted-imports')
  })

  it('rejects files outside the agreed folders', async () => {
    expect(await brokenRules('src/helpers/a.ts', 'export const a = 1\n')).toContain(
      'boundaries/no-unknown-files',
    )
  })
})

describe('raw colours', () => {
  it.each([
    `'#0B0F17'`,
    `'#fff'`,
    `'rgb(1 2 3)'`,
    `'oklch(0.5 0 0)'`,
    `'flex bg-red-500'`,
    `'hover:text-white'`,
    '`text-emerald-400 ${String(1)}`',
  ])('rejects %s', async (value) => {
    expect(await brokenRules('src/ui-lib/a.ts', `export const a = ${value}\n`)).toContain(
      'no-restricted-syntax',
    )
  })

  it.each([`'bg-primary text-muted-foreground'`, `'whitespace-nowrap'`, `'#root'`])(
    'allows %s',
    async (value) => {
      expect(await brokenRules('src/ui-lib/a.ts', `export const a = ${value}\n`)).toEqual([])
    },
  )
})
