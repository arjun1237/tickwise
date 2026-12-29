import { queryOptions } from '@tanstack/react-query'

import type { CoveredType } from '@/lib/market/instruments'
import { rankInstruments } from '@/lib/market/suggestions'
import type { Instrument, Market } from '@/lib/schemas/market-data'

import { instrumentsQuery } from './instruments'
import { quotesQuery } from './quotes'

/**
 * Every instrument of one type in a market, the top ones first. It has its own place in the cache,
 * so live quotes can't change the order while someone is choosing.
 */
export const rankedQuery = (market: Market, type: CoveredType) =>
  queryOptions({
    queryKey: ['ranked-instruments', market, type],
    queryFn: async ({ client }): Promise<Instrument[]> => {
      const instruments: Instrument[] = await client.ensureQueryData(instrumentsQuery(market, type))
      // The API sends the main index first
      if (type === 'index') return instruments
      // Often there already, as the overview and the Screener show the same quotes
      const symbols = instruments.map(({ symbol }) => symbol)
      return rankInstruments(instruments, await client.ensureQueryData(quotesQuery(symbols)))
    },
    staleTime: 5 * 60_000,
  })
