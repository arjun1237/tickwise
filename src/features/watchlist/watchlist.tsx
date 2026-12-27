import { Link } from '@tanstack/react-router'
import { useState } from 'react'

import { useWatchlist, watch, type WatchedStock } from '@/data/storage/watchlist'
import { formatSelection, MOST_COMPARED } from '@/lib/market/comparison'
import { markets } from '@/lib/market/markets'
import { parseSymbol } from '@/lib/market/symbols'
import { marketSchema, type Market } from '@/lib/schemas/market-data'
import { Panel } from '@/ui-lib/common/panel'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { Button } from '@/ui-lib/primitives/button'

import { Digest } from './digest'
import { FEWEST_FOR_VARIETY } from './layout'
import { EmptyWatchlist } from './starters'
import { useWatched } from './use-watched'
import { Variety } from './variety'
import { WatchedTable, type RowAction } from './watched-table'
import { WatchlistSkeleton } from './watchlist-skeleton'

interface Removed {
  saved: WatchedStock
  name: string
}

/** The watched stocks of both markets, with `market` first. */
export function Watchlist({ market, action }: { market: Market; action: RowAction }) {
  return (
    <SectionBoundary errorTitle="Couldn't open your watchlist" skeleton={<WatchlistSkeleton />}>
      <WatchedMarkets first={market} action={action} />
    </SectionBoundary>
  )
}

function WatchedMarkets({ first, action }: { first: Market; action: RowAction }) {
  // Not a suspense query: this one reads the browser's own storage
  const watched = useWatchlist()
  const [removed, setRemoved] = useState<Removed | null>(null)
  if (!watched) return <WatchlistSkeleton />

  const order = [first, ...marketSchema.options.filter((market) => market !== first)]
  return (
    <div className="grid grid-cols-1 gap-4">
      {/* Gone once the stock is back, however it was added */}
      {removed && !watched.some(({ symbol }) => symbol === removed.saved.symbol) && (
        <Undo removed={removed} onClose={() => setRemoved(null)} />
      )}
      {watched.length === 0 && <EmptyWatchlist market={first} />}
      {order.map((market) => {
        const stocks = watched.filter(({ symbol }) => parseSymbol(symbol).market === market)
        if (stocks.length === 0) return null
        return (
          <Panel
            key={market}
            title={markets[market].name}
            help={stocks.length > 1 && <CompareLink stocks={stocks} />}
          >
            <SectionBoundary
              errorTitle="Couldn't load the prices"
              skeleton={<WatchlistSkeleton rows={stocks.length} />}
            >
              <WatchedMarket
                market={market}
                watched={stocks}
                action={action}
                onRemoved={(saved, name) => setRemoved({ saved, name })}
              />
            </SectionBoundary>
          </Panel>
        )
      })}
    </div>
  )
}

function WatchedMarket({
  market,
  watched,
  action,
  onRemoved,
}: {
  market: Market
  watched: WatchedStock[]
  action: RowAction
  onRemoved: (saved: WatchedStock, name: string) => void
}) {
  const rows = useWatched(market, watched)
  return (
    <>
      <Digest market={market} rows={rows} />
      <WatchedTable market={market} rows={rows} action={action} onRemoved={onRemoved} />
      {rows.length >= FEWEST_FOR_VARIETY && <Variety rows={rows} />}
    </>
  )
}

function CompareLink({ stocks }: { stocks: WatchedStock[] }) {
  const symbols = stocks.slice(0, MOST_COMPARED).map(({ symbol }) => symbol)
  return (
    <Link
      to="/compare"
      search={{ stocks: formatSelection(symbols) }}
      className="ml-2 rounded-sm text-xs text-primary underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {stocks.length > MOST_COMPARED ? `Compare the first ${MOST_COMPARED}` : 'Compare these'}
    </Link>
  )
}

/** Puts a stock back with its date, price and reason, which a new star would lose. */
function Undo({ removed: { saved, name }, onClose }: { removed: Removed; onClose: () => void }) {
  const [hasFailed, setFailed] = useState(false)
  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card px-4 py-2 text-sm"
    >
      <p>{hasFailed ? "Couldn't put it back. Try again." : `${name} was removed.`}</p>
      <div className="flex gap-2">
        <Button
          variant="outline"
          onClick={() => void watch(saved).then(onClose, () => setFailed(true))}
        >
          Undo
        </Button>
        <Button variant="ghost" onClick={onClose}>
          Close
        </Button>
      </div>
    </div>
  )
}
