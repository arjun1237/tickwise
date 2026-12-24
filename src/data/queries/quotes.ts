import { queryOptions, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import { z } from 'zod'

import { get } from '@/data/api/client'
import { endpoints } from '@/data/api/endpoints'
import { subscribeToQuotes } from '@/data/realtime/quote-stream'
import { quoteSchema } from '@/lib/schemas/market-data'

export const fetchQuotes = (symbols: string[], signal?: AbortSignal) =>
  get(
    endpoints.quotes,
    symbols.map((symbol) => ['symbol', symbol]),
    z.array(quoteSchema),
    signal,
  )

export const quotesQuery = (symbols: string[]) =>
  queryOptions({
    queryKey: ['quotes', symbols],
    queryFn: ({ signal }) => fetchQuotes(symbols, signal),
  })

/** Quotes in the same order as `symbols`, kept up to date by the live stream. */
export function useLiveQuotes(symbols: string[]) {
  const queryClient = useQueryClient()
  const { data } = useSuspenseQuery(quotesQuery(symbols))

  // Callers often build the array while rendering, so compare its contents instead
  const key = symbols.join()
  useEffect(() => {
    const subscribed = key.split(',')
    return subscribeToQuotes(subscribed, (updates) => {
      queryClient.setQueryData(quotesQuery(subscribed).queryKey, (quotes) =>
        quotes?.map((quote) => updates.find(({ symbol }) => symbol === quote.symbol) ?? quote),
      )
    })
  }, [key, queryClient])

  return data
}
