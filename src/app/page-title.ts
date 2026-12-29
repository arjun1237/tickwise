import type { CoveredInstrument } from '@/lib/market/instruments'
import { instrumentText, pageTexts, type PagePath } from '@/lib/page-texts'

/** The browser tab's title, for a route's `head` option. */
export const pageTitle = (title: string) => () => ({ meta: [{ title: `${title} · Tickwise` }] })

/** The title and description of a page, for a route's `head` option. */
export const pageHead = (path: PagePath) => () => {
  const { title, description } = pageTexts[path]
  return { meta: [...pageTitle(title)().meta, { name: 'description', content: description }] }
}

/** What a shared page of an instrument is called, as in the preview of its link. */
export const shareTitle = (instrument: CoveredInstrument) =>
  `${instrumentText(instrument).title} · Tickwise`
