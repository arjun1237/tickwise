import { useQueryClient } from '@tanstack/react-query'

import { quotesQuery } from '@/data/queries/quotes'
import { updateWatched, watch } from '@/data/storage/watchlist'

/** Adds a stock with its current price, which may arrive a moment later. */
export function useWatch() {
  const queryClient = useQueryClient()
  return async (symbol: string) => {
    await watch({ symbol, addedAt: Date.now() })
    try {
      const [quote] = await queryClient.fetchQuery({ ...quotesQuery([symbol]), staleTime: 5000 })
      if (quote) await updateWatched(symbol, { price: quote.price })
    } catch {
      // The watchlist then takes the close of that day
    }
  }
}
