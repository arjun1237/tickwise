import { Link } from '@tanstack/react-router'
import { useMemo, useState } from 'react'

import { useWatchlist, watch, type Watched } from '@/data/storage/watchlist'
import {
  comparedTypes,
  formatSelection,
  MOST_COMPARED,
  type ComparedType,
} from '@/lib/market/comparison'
import { coveredTypes, typeWords, type CoveredType } from '@/lib/market/instruments'
import { markets } from '@/lib/market/markets'
import { parseSymbol } from '@/lib/market/symbols'
import { marketSchema, type Market } from '@/lib/schemas/market-data'
import { Panel } from '@/ui-lib/common/panel'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { Button } from '@/ui-lib/primitives/button'

import { Digest } from './digest'
import { FEWEST_FOR_VARIETY } from './layout'
import { EmptyWatchlist } from './starters'
import { useWatched, type WatchedRow } from './use-watched'
import { Variety } from './variety'
import { WatchedTable, type RowAction } from './watched-table'
import { WatchlistSkeleton } from './watchlist-skeleton'

interface Removed {
  saved: Watched
  name: string
}

/** What is watched in both markets, with `market` first. */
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
        const ofMarket = watched.filter(({ symbol }) => parseSymbol(symbol).market === market)
        if (ofMarket.length === 0) return null
        const ofType = (wanted: CoveredType) =>
          ofMarket.filter(({ type = 'stock' }) => type === wanted)
        const counts = Object.fromEntries(coveredTypes.map((type) => [type, ofType(type).length]))
        return (
          <Panel
            key={market}
            title={markets[market].name}
            help={
              <>
                {comparedTypes.map((type) => (
                  <CompareLink
                    key={type}
                    type={type}
                    watched={ofType(type)}
                    isMixed={counts[type]! < ofMarket.length}
                  />
                ))}
              </>
            }
          >
            <SectionBoundary
              errorTitle="Couldn't load the prices"
              skeleton={<WatchlistSkeleton counts={counts} />}
            >
              <WatchedMarket
                market={market}
                watched={ofMarket}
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
  watched: Watched[]
  action: RowAction
  onRemoved: (saved: Watched, name: string) => void
}) {
  const rows = useWatched(market, watched)
  return (
    <>
      <Digest market={market} rows={rows} />
      {/* A table for each type, so that sorting never ranks an index against stocks */}
      <div className="divide-y">
        {coveredTypes.map((type) => {
          const ofType = rows.filter(({ instrument }) => instrument.type === type)
          return (
            ofType.length > 0 && (
              <div key={type}>
                <WatchedTable {...{ market, type, action, onRemoved }} rows={ofType} />
                {type === 'stock' && <StockVariety rows={ofType} />}
              </div>
            )
          )
        })}
      </div>
    </>
  )
}

/** ETFs and indices have no sector to count. Nothing for a short list. */
function StockVariety({ rows }: { rows: WatchedRow[] }) {
  const stocks = useMemo(
    () =>
      rows.flatMap(({ instrument, candles }) =>
        instrument.type === 'stock' ? [{ stock: instrument, candles }] : [],
      ),
    [rows],
  )
  return stocks.length >= FEWEST_FOR_VARIETY && <Variety rows={stocks} />
}

/** One for each type, as they never mix in a comparison. */
function CompareLink({
  type,
  watched,
  isMixed,
}: {
  type: ComparedType
  watched: Watched[]
  /** Whether the market has other types too */
  isMixed: boolean
}) {
  if (watched.length < 2) return null
  const noun = type === 'stock' ? 'stocks' : typeWords[type].many
  const symbols = watched.slice(0, MOST_COMPARED).map(({ symbol }) => symbol)
  return (
    <Link
      to="/compare"
      search={{ stocks: formatSelection(symbols) }}
      className="ml-2 rounded-sm text-xs text-primary underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {watched.length > MOST_COMPARED
        ? `Compare the first ${MOST_COMPARED}${isMixed ? ` ${noun}` : ''}`
        : `Compare ${isMixed ? `the ${noun}` : 'these'}`}
    </Link>
  )
}

/** Puts it back with its date, price and reason, which a new star would lose. */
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
