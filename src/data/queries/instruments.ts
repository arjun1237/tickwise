import { queryOptions, useSuspenseQuery } from '@tanstack/react-query'
import { z } from 'zod'

import { get } from '@/data/api/client'
import { endpoints } from '@/data/api/endpoints'
import {
  etfSchema,
  indexSchema,
  stockSchema,
  trustSchema,
  type InstrumentType,
  type Market,
} from '@/lib/schemas/market-data'

const schemas = {
  stock: stockSchema,
  index: indexSchema,
  etf: etfSchema,
  trust: trustSchema,
} satisfies Record<InstrumentType, z.ZodType>

/** Every instrument of one type in a market. */
export const instrumentsQuery = <Type extends InstrumentType>(market: Market, type: Type) =>
  queryOptions({
    queryKey: ['instruments', market, type],
    queryFn: ({ signal }) =>
      get(
        endpoints.instruments,
        [
          ['market', market],
          ['type', type],
        ],
        z.array(schemas[type]),
        signal,
      ),
    staleTime: Infinity, // The list doesn't change during a visit
  })

/** The ETFs of a market. */
export const useEtfs = (market: Market) => useSuspenseQuery(instrumentsQuery(market, 'etf')).data

/** The indices of a market, the most important ones first. */
export const useIndices = (market: Market) =>
  useSuspenseQuery(instrumentsQuery(market, 'index')).data
