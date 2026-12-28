import { Link } from '@tanstack/react-router'
import { ChevronRightIcon } from 'lucide-react'

import { useIndices } from '@/data/queries/instruments'
import { useLiveQuotes } from '@/data/queries/quotes'
import { formatLevel } from '@/lib/format/numbers'
import { explain } from '@/lib/glossary'
import { termsOfIndex } from '@/lib/market/instruments'
import { dayChange } from '@/lib/market/overview'
import type { Market } from '@/lib/schemas/market-data'
import { Change } from '@/ui-lib/common/change'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { Skeleton } from '@/ui-lib/primitives/skeleton'

/** As many as fit in a row. The others are in search. */
const TILES = 3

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
  const indices = useIndices(market).slice(0, TILES)
  const quotes = useLiveQuotes(indices.map(({ symbol }) => symbol))
  return (
    <ul className="grid h-full gap-4 sm:grid-cols-3">
      {indices.map(({ symbol, name }, i) => {
        const quote = quotes[i]!
        return (
          <li
            key={symbol}
            className="relative grid content-between gap-2 rounded-xl border bg-card p-4 hover:bg-accent"
          >
            <div className="flex items-center gap-1.5">
              <h2 className="text-sm text-muted-foreground">
                <Link
                  to="/indices/$index"
                  params={{ index: symbol }}
                  // Stretched over the tile, so all of it can be clicked
                  className="outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-3 focus-visible:after:ring-ring/50"
                >
                  {name}
                </Link>
              </h2>
              {/* Above the link */}
              <HelpTip className="z-10" terms={explain(...termsOfIndex(symbol), 'previousClose')} />
              <ChevronRightIcon aria-hidden className="ml-auto size-4 text-muted-foreground" />
            </div>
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
