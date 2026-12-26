import { createFileRoute } from '@tanstack/react-router'
import { useDeferredValue } from 'react'

import { pageTitle } from '@/app/page-title'
import { Screener } from '@/features/screener'
import { WatchButton } from '@/features/watchlist'
import { marketSchema, type Stock } from '@/lib/schemas/market-data'
import { fromSearch, toSearch, type ScreenSearch } from '@/lib/screener/link'
import { usePreferences } from '@/stores/preferences'

// The address holds the filters and their market, so a screen can be shared as a link
export const Route = createFileRoute('/screener')({
  validateSearch: ({ market, sectors, filters }: Record<string, unknown>): ScreenSearch => {
    const known = marketSchema.safeParse(market)
    // Limits only have a currency with a market
    return known.success ? toSearch(fromSearch(sectors, filters, known.data), known.data) : {}
  },
  head: pageTitle('Screener'),
  component: ScreenerPage,
})

const watchButton = (stock: Stock) => <WatchButton stock={stock} />

function ScreenerPage() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const saved = usePreferences((state) => state.market)
  const chosen = search.market ?? saved
  // Deferred together, so the old market stays visible with its own filters until the new one is there
  const shown = useDeferredValue(`${chosen}|${search.sectors ?? ''}|${search.filters ?? ''}`)
  const [market, sectors, filters] = shown.split('|') as [typeof chosen, string, string]
  return (
    <div className="grid grid-cols-1 gap-4">
      <h1 className="text-2xl font-bold tracking-tight">Screener</h1>
      <Screener
        market={market}
        screen={fromSearch(sectors, filters, market)}
        action={watchButton}
        onChange={(screen, isTyping = false) =>
          // Typing a limit isn't a step for the back button
          void navigate({ search: toSearch(screen, market), replace: isTyping, resetScroll: false })
        }
      />
    </div>
  )
}
