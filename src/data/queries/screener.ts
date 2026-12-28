import { usePrefetchQuery, useSuspenseQuery } from '@tanstack/react-query'

import type { Market } from '@/lib/schemas/market-data'
import { measureEtfs, measureMarket, measureTrusts } from '@/lib/screener/measure'

import { etfFactsQuery, useEtfFacts } from './etf'
import { useEtfs, useTrusts } from './instruments'
import { useLiveQuotes } from './quotes'
import { companiesQuery, useCompanies } from './ratios'
import { trustFactsQuery } from './trust'
import { useMarketYear, yearQuery } from './year'

/**
 * Every figure that a screen can use, for all stocks of a market at their live prices. The
 * indicators take a few milliseconds for 30 stocks, so they need no worker.
 */
export function useMeasuredStocks(market: Market) {
  // Otherwise the ratios would only start to load after the year of prices
  usePrefetchQuery(companiesQuery(market))
  const { year, rows } = useMarketYear(market)
  const companies = useCompanies(market)
  return measureMarket(rows, companies, year)
}

/** The same for all ETFs of a market. */
export function useMeasuredEtfs(market: Market) {
  // Otherwise each would only start to load after the one before
  usePrefetchQuery(etfFactsQuery(market))
  usePrefetchQuery(yearQuery(market, 'etf'))
  const etfs = useEtfs(market)
  const quotes = useLiveQuotes(etfs.map(({ symbol }) => symbol))
  const facts = useEtfFacts(market)
  const { data: year } = useSuspenseQuery(yearQuery(market, 'etf'))
  return measureEtfs(
    etfs.map((etf, i) => ({ etf, quote: quotes[i]! })),
    facts,
    year,
  )
}

/** The same for all REITs and InvITs of a market. */
export function useMeasuredTrusts(market: Market) {
  usePrefetchQuery(trustFactsQuery(market))
  usePrefetchQuery(yearQuery(market, 'trust'))
  const trusts = useTrusts(market)
  const quotes = useLiveQuotes(trusts.map(({ symbol }) => symbol))
  const { data: facts } = useSuspenseQuery(trustFactsQuery(market))
  const { data: year } = useSuspenseQuery(yearQuery(market, 'trust'))
  return measureTrusts(
    trusts.map((trust, i) => ({ trust, quote: quotes[i]! })),
    facts,
    year,
  )
}
