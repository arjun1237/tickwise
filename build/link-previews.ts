import { readFileSync } from 'node:fs'

import type { Plugin } from 'vite'

import { instrumentText, pageTexts, type PageText } from '../src/lib/page-texts.ts'

// Apps that show a preview of a link, such as WhatsApp, don't run JavaScript. So the build writes a
// copy of index.html for each page, with its own title and description. The rewrites in vercel.json
// send each address to its copy, and anything they don't know to index.html.

const SITE = 'https://tickwise-plum.vercel.app'
/** Where the tags go in index.html. */
const PLACE = '<!-- link preview -->'
const SIMULATED = 'Prices and figures are simulated.'

const folders = { stock: 'stocks', index: 'indices', etf: 'etfs', trust: 'trusts' } as const

interface Listed {
  type: keyof typeof folders
  symbol: string
  name: string
}

const instruments = ['in', 'us'].flatMap(
  (market) =>
    JSON.parse(
      readFileSync(new URL(`../src/mocks/fixtures/${market}.json`, import.meta.url), 'utf8'),
    ) as Listed[],
)

/** The file of each page. Windows can't have ":" in a file name, so symbols use "/" instead. */
export const previews: { file: string; address: string; text: PageText }[] = [
  ...Object.entries(pageTexts)
    // The home page is index.html itself
    .filter(([path]) => path !== '/')
    .map(([path, text]) => ({ file: `previews${path}.html`, address: path, text })),
  ...instruments.map((instrument) => {
    const folder = folders[instrument.type]
    return {
      file: `previews/${folder}/${instrument.symbol.replace(':', '/')}.html`,
      address: `/${folder}/${instrument.symbol}`,
      text: instrumentText(instrument),
    }
  }),
]

const escape = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;')

/**
 * The tags for one page. `data-preview` lets the app remove them when it starts and sets its own.
 * It comes last, in case an app's simple reader expects the usual attributes first.
 * There is no `og:url` on purpose: some apps would open it instead of the shared link, and lose what
 * comes after the "?" of a comparison.
 */
export function previewTags({ title, description }: PageText, isSimulated: boolean) {
  const about = isSimulated ? `${description} ${SIMULATED}` : description
  const meta: [kind: 'name' | 'property', key: string, content: string][] = [
    ['name', 'description', about],
    ['property', 'og:site_name', 'Tickwise'],
    ['property', 'og:type', 'website'],
    ['property', 'og:title', title],
    ['property', 'og:description', about],
    ['property', 'og:image', `${SITE}/share.jpg`],
    ['property', 'og:image:type', 'image/jpeg'],
    ['property', 'og:image:width', '1200'],
    ['property', 'og:image:height', '630'],
    ['property', 'og:image:alt', 'Tickwise: Indian and US stocks, explained'],
    ['name', 'twitter:card', 'summary_large_image'],
    ['name', 'twitter:image', `${SITE}/share.jpg`],
  ]
  return [
    `<title data-preview>${escape(title)} · Tickwise</title>`,
    ...meta.map(
      ([kind, key, content]) =>
        `<meta ${kind}="${key}" content="${escape(content)}" data-preview />`,
    ),
  ].join('\n    ')
}

/** Writes the previews next to the built index.html. */
export function linkPreviews(): Plugin {
  let isSimulated = false
  return {
    name: 'tickwise:link-previews',
    apply: 'build',
    enforce: 'post',
    configResolved({ env }) {
      isSimulated = env.VITE_DATA_SOURCE === 'simulated'
    },
    generateBundle(_, bundle) {
      const page = bundle['index.html']
      if (page?.type !== 'asset' || !String(page.source).includes(PLACE)) {
        return this.error(`index.html needs "${PLACE}" for the link previews`)
      }
      const html = String(page.source)
      const fill = (text: PageText) => html.replace(PLACE, () => previewTags(text, isSimulated))
      for (const { file, text } of previews) {
        this.emitFile({ type: 'asset', fileName: file, source: fill(text) })
      }
      // Also for addresses without a preview of their own
      page.source = fill({
        title: 'Indian and US stocks, explained',
        description: pageTexts['/about'].description,
      })
    },
  }
}
