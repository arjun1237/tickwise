import { useLiveQuotes } from '@/data/queries/quotes'
import { formatLevel } from '@/lib/format/numbers'
import { markets } from '@/lib/market/markets'
import { dayChange } from '@/lib/market/overview'
import type { Market } from '@/lib/schemas/market-data'
import { Change } from '@/ui-lib/common/change'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { Skeleton } from '@/ui-lib/primitives/skeleton'

/** The market's main indices, one tile each. */
export function MarketIndices({ market }: { market: Market }) {
  return (
    <section aria-label="Indices">
      <SectionBoundary
        errorTitle="Couldn't load the indices"
        skeleton={<IndexTilesSkeleton />}
        resetKey={market}
      >
        <IndexTiles market={market} />
      </SectionBoundary>
    </section>
  )
}

function IndexTiles({ market }: { market: Market }) {
  const { indices } = markets[market]
  const quotes = useLiveQuotes(indices.map(({ symbol }) => symbol))
  return (
    <ul className="grid h-full gap-4 sm:grid-cols-3">
      {indices.map(({ symbol, name }, i) => {
        const quote = quotes[i]!
        return (
          <li key={symbol} className="grid content-between gap-2 rounded-xl border bg-card p-4">
            <h2 className="text-sm text-muted-foreground">{name}</h2>
            <p className="font-mono text-xl font-semibold lg:text-2xl">
              {formatLevel(quote.price, market)}
            </p>
            <p className="flex flex-wrap items-baseline justify-between gap-x-3 text-xs text-muted-foreground">
              <Change ratio={dayChange(quote)} className="text-sm font-semibold" />
              <span>
                Prev. close{' '}
                <span className="font-mono">{formatLevel(quote.previousClose, market)}</span>
              </span>
            </p>
          </li>
        )
      })}
    </ul>
  )
}

function IndexTilesSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {[0, 1, 2].map((tile) => (
        <Skeleton key={tile} className="h-33 rounded-xl" />
      ))}
    </div>
  )
}
