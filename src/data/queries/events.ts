import { useQuery } from '@tanstack/react-query'

import type { EventSources } from '@/lib/market/day-events'

import { dividendsQuery } from './dividends'
import { fundamentalsQuery } from './fundamentals'
import { companyNewsQuery } from './news'

const none: never[] = []

/**
 * What came out about a company: stories, yearly results and dividends. An extra to prices, so it
 * never holds them up. A part that is still loading or failed is empty, and `state` says so.
 */
export function useEventSources(symbol: string): EventSources & {
  state: 'loading' | 'failed' | 'complete'
} {
  const news = useQuery(companyNewsQuery(symbol))
  const accounts = useQuery(fundamentalsQuery(symbol))
  const payments = useQuery(dividendsQuery(symbol))
  const all = [news, accounts, payments]
  return {
    stories: news.data ?? none,
    years: accounts.data?.years ?? none,
    dividends: payments.data ?? none,
    state: all.some(({ data, isError }) => isError && !data)
      ? 'failed'
      : all.some(({ isPending }) => isPending)
        ? 'loading'
        : 'complete',
  }
}
