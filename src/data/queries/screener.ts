import { usePrefetchQuery } from '@tanstack/react-query'

import type { Market } from '@/lib/schemas/market-data'
import { measureMarket } from '@/lib/screener/measure'

import { companiesQuery, useCompanies } from './ratios'
import { useMarketYear } from './year'

/**
 * Every figure that a screen can use, for all stocks of a market at their live prices. The
 * indicators take a few milliseconds for 30 stocks, so they need no worker.
 */
export function useMeasuredMarket(market: Market) {
  // Otherwise the ratios would only start to load after the year of prices
  usePrefetchQuery(companiesQuery(market))
  const { year, rows } = useMarketYear(market)
  const companies = useCompanies(market)
  return measureMarket(rows, companies, year)
}
