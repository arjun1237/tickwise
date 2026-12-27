import { useLocation } from '@tanstack/react-router'
import { useEffect, useRef } from 'react'

import { useIndices } from '@/data/queries/instruments'
import { useLiveQuotes } from '@/data/queries/quotes'
import { formatLevel } from '@/lib/format/numbers'
import { explain, type TermId } from '@/lib/glossary'
import { dayChange } from '@/lib/market/overview'
import type { Market } from '@/lib/schemas/market-data'
import { Change } from '@/ui-lib/common/change'
import { goToSection } from '@/ui-lib/common/go-to-section'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { Skeleton } from '@/ui-lib/primitives/skeleton'

/** As many as fit in a row. The others are in search. */
const TILES = 3

const indexTerms: Record<string, TermId> = {
  'NSE:NIFTY': 'nifty',
  'BSE:SENSEX': 'sensex',
  'NSE:BANKNIFTY': 'bankNifty',
  'SP:SPX': 'sp500',
  'NASDAQ:IXIC': 'nasdaqComposite',
  'DJ:DJI': 'dowJones',
}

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

/** Goes to the tile of an index that was chosen in search, once per choice. */
function useShowChosen(symbols: string[]) {
  const hash = useLocation({ select: (location) => location.hash })
  const visit = useLocation({ select: ({ state }) => state.__TSR_key })
  const shown = useRef<string>(undefined)
  useEffect(() => {
    if (!symbols.includes(hash) || shown.current === visit) return
    shown.current = visit
    goToSection(hash)
  }, [hash, symbols, visit])
}

function IndexTiles({ market }: { market: Market }) {
  const indices = useIndices(market).slice(0, TILES)
  const quotes = useLiveQuotes(indices.map(({ symbol }) => symbol))
  useShowChosen(indices.map(({ symbol }) => symbol))
  return (
    <ul className="grid h-full gap-4 sm:grid-cols-3">
      {indices.map(({ symbol, name }, i) => {
        const quote = quotes[i]!
        const term = indexTerms[symbol]
        return (
          <li
            key={symbol}
            id={symbol}
            tabIndex={-1}
            className="grid scroll-mt-12 content-between gap-2 rounded-xl border bg-card p-4 outline-none focus:border-ring focus:ring-3 focus:ring-ring/50"
          >
            <div className="flex items-center gap-1.5">
              <h2 className="text-sm text-muted-foreground">{name}</h2>
              {term && <HelpTip terms={explain(term, 'index', 'previousClose')} />}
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
