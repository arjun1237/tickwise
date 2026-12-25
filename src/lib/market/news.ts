import type { Candle, Market, Stock } from '@/lib/schemas/market-data'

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

/** Where to find real news and official documents about a company. */
export function realNewsLinks({ symbol, name, market }: Pick<Stock, 'symbol' | 'name' | 'market'>) {
  const { ticker } = parseSymbol(symbol)
  const search = new URLSearchParams({
    q: `${name.replace(/[()]/g, '')} stock`,
    ...(market === 'IN'
      ? { hl: 'en-IN', gl: 'IN', ceid: 'IN:en' }
      : { hl: 'en-US', gl: 'US', ceid: 'US:en' }),
  })
  const code = encodeURIComponent(ticker)
  return {
    search: { site: 'Google News', url: `https://news.google.com/search?${search}` },
    filings:
      market === 'IN'
        ? {
            site: 'NSE',
            url: `https://www.nseindia.com/companies-listing/corporate-filings-announcements?symbol=${code}`,
          }
        : {
            site: 'SEC',
            url: `https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=${code}&owner=include&count=40`,
          },
  }
}
