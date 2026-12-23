import { createFileRoute } from '@tanstack/react-router'

import { pageTitle } from '@/app/page-title'
import { Watchlist } from '@/features/watchlist'
import { usePreferences } from '@/stores/preferences'

export const Route = createFileRoute('/watchlist')({
  head: pageTitle('Watchlist'),
  component: WatchlistPage,
})

function WatchlistPage() {
  const market = usePreferences((state) => state.market)
  return (
    <div className="grid grid-cols-1 gap-4">
      <h1 className="text-2xl font-bold tracking-tight">Watchlist</h1>
      <Watchlist market={market} />
    </div>
  )
}
