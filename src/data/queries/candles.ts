import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'

import { get } from '@/data/api/client'
import { endpoints } from '@/data/api/endpoints'
import { candleSchema, type Timeframe } from '@/lib/schemas/market-data'

export const candlesQuery = (symbol: string, timeframe: Timeframe, limit = 300) =>
  queryOptions({
    queryKey: ['candles', symbol, timeframe, limit],
    queryFn: ({ signal }) =>
      get(
        endpoints.candles,
        [
          ['symbol', symbol],
          ['timeframe', timeframe],
          ['limit', String(limit)],
        ],
        z.array(candleSchema),
        signal,
      ),
  })
