import type { Candle, EtfProfile, Market } from '@/lib/schemas/market-data'

import type { CoveredInstrument } from './instruments'
import { parseSymbol } from './symbols'
import { marketDate, sessionOn, tradingDaysBetween } from './sessions'

/** When a story came out, compared with the trading hours of that day. */
export type NewsTiming = 'before' | 'during' | 'after' | 'closed'

export function newsTiming(publishedAt: number, market: Market): NewsTiming {
  const date = marketDate(publishedAt, market)
  if (tradingDaysBetween(date, date, market).length === 0) return 'closed'
  const { open, close } = sessionOn(date, market)
  if (publishedAt < open) return 'before'
  return publishedAt < close ? 'during' : 'after'
}

/**
 * How far the price has moved from the last close before a story to the latest price. It says
 * what happened after the story, never that the story was the reason. Expects daily candles,
 * oldest first. Nothing if they don't reach back to the story.
 */
export function changeSinceStory(candles: Candle[], publishedAt: number, market: Market) {
  const before = candles.findLast(
    ({ time }) => sessionOn(marketDate(time, market), market).close <= publishedAt,
  )
  const latest = candles.at(-1)
  // Without a later session, there is no move yet
  if (!before || !latest || latest === before) return null
  return latest.close / before.close - 1
}

const editions = {
  IN: { hl: 'en-IN', gl: 'IN', ceid: 'IN:en' },
  US: { hl: 'en-US', gl: 'US', ceid: 'US:en' },
} satisfies Record<Market, object>

const newsSearch = (words: string, market: Market) =>
  `https://news.google.com/search?${new URLSearchParams({ q: words.replace(/[()]/g, ''), ...editions[market] })}`

/** The name with the word that tells a search what it is, unless the name has it already. */
const withWord = (name: string, word: string) =>
  name.split(' ').includes(word) ? name : `${name} ${word}`

function filings(symbol: string, market: Market) {
  const code = encodeURIComponent(parseSymbol(symbol).ticker)
  return market === 'IN'
    ? {
        label: 'Official filings at NSE',
        url: `https://www.nseindia.com/companies-listing/corporate-filings-announcements?symbol=${code}`,
      }
    : {
        label: 'Official filings at SEC',
        url: `https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=${code}&owner=include&count=40`,
      }
}

/**
 * Where to find real news about an instrument, and the official documents of a
 * company or a US REIT. An ETF
 * also gets a search for what it follows, once its `profile` is known.
 */
export function realNewsLinks(
  { type, symbol, name, market }: Pick<CoveredInstrument, 'type' | 'symbol' | 'name' | 'market'>,
  profile?: Pick<EtfProfile, 'tracks' | 'companies' | 'gold'>,
): { label: string; url: string }[] {
  const search = (words: string) => ({ label: 'Google News', url: newsSearch(words, market) })
  switch (type) {
    case 'stock':
      return [search(`${name} stock`), filings(symbol, market)]
    case 'trust': {
      const own = search(/\b(REIT|InvIT|Trust)\b/.test(name) ? name : `${name} REIT`)
      // The page at NSE lists companies
      return market === 'US' ? [own, filings(symbol, market)] : [own]
    }
    case 'index':
      return [search(withWord(name, 'index'))]
    case 'etf': {
      const own = search(withWord(name, 'ETF'))
      if (!profile) return [own]
      const { tracks, companies, gold } = profile
      const followed = companies ? withWord(tracks.name, 'index') : tracks.name
      return [
        own,
        {
          label: `Google News about ${gold ? 'gold' : tracks.name}`,
          url: newsSearch(followed, market),
        },
      ]
    }
  }
}
