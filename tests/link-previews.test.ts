import { existsSync, readFileSync } from 'node:fs'

import { expect, it } from 'vitest'

import { previews, previewTags } from '../build/link-previews.ts'
import { instrumentText } from '../src/lib/page-texts.ts'

interface Rewrite {
  source: string
  destination: string
}
const { rewrites } = JSON.parse(readFileSync('vercel.json', 'utf8')) as { rewrites: Rewrite[] }

/** The file that Vercel answers an address with. Covers only the kinds of rules in vercel.json. */
function fileOf(address: string) {
  for (const { source, destination } of rewrites) {
    // ":ticker(TCS|INFY)" is a name for a group, and "\:" is a colon in the address
    const pattern = source.replace(/(?<!\\):\w+(?=\()/g, '').replaceAll('\\:', ':')
    const match = new RegExp(`^${pattern}$`).exec(address)
    if (match) return destination.replace(/:\w+/, match[1]).slice(1)
  }
  return undefined
}

// Fails after a change to the stocks or pages: add or remove them in vercel.json too
it('sends every page to its own preview', () => {
  const wrong = previews.filter(({ file, address }) => fileOf(address) !== file)
  expect(wrong.map(({ address }) => address)).toEqual([])

  const listed = rewrites.flatMap(
    ({ source }) => /:\w+\((.+)\)$/.exec(source)?.[1]?.split('|') ?? [],
  )
  expect(listed).toHaveLength(previews.length)
})

it.each(['/', '/stocks/NSE:UNKNOWN', '/stocks/NYSE:TCS', '/nowhere', '/stocks/NSE:TCS/more'])(
  'leaves %s to the app',
  (address) => {
    expect(fileOf(address)).toBe('index.html')
  },
)

it('escapes names, and says when the figures are simulated', () => {
  const text = instrumentText({ type: 'stock', symbol: 'NSE:M&M', name: 'Mahindra & "Mahindra"' })
  const tags = previewTags(text, true)
  expect(tags).toContain('content="Mahindra &amp; &quot;Mahindra&quot; (NSE:M&amp;M)"')
  expect(tags).toContain('simulated')
  expect(previewTags(text, false)).not.toContain('simulated')
})

it('leaves out the address, as some apps would open it instead of the shared link', () => {
  expect(previews.map(({ text }) => previewTags(text, true)).join()).not.toContain('og:url')
})

it('puts the usual attributes first, for simple readers', () => {
  expect(previewTags(previews[0].text, true)).toContain(
    '<meta property="og:image" content="https://',
  )
})

it('has the picture', () => {
  expect(existsSync('public/share.jpg')).toBe(true)
})
