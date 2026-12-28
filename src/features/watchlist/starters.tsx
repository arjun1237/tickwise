import { Link } from '@tanstack/react-router'
import { useState } from 'react'

import { useMarketQuotes } from '@/data/queries/market-quotes'
import { pickStarters } from '@/lib/market/watching'
import type { Market } from '@/lib/schemas/market-data'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { Button } from '@/ui-lib/primitives/button'
import { Skeleton } from '@/ui-lib/primitives/skeleton'

import { useWatch } from './use-watch'

const COUNT = 4
const list = 'flex min-h-9 flex-wrap justify-center gap-2'

/** What to do with an empty list, with a few stocks to add at once. */
export function EmptyWatchlist({ market }: { market: Market }) {
  return (
    <div className="grid justify-items-center gap-3 rounded-xl border bg-card px-4 py-14 text-center">
      <p className="text-lg font-semibold">You aren't watching anything yet</p>
      <p className="max-w-prose text-sm text-muted-foreground">
        A watchlist remembers the price when you added something and why you did, and tells you what
        changed since your last visit. Press the star beside a stock on the{' '}
        <Link to="/" className="text-primary underline underline-offset-4">
          Markets
        </Link>{' '}
        page, or add an ETF, a REIT, an InvIT or an index on its own page. Or try it with one of
        these:
      </p>
      <SectionBoundary
        errorTitle="Couldn't load the stocks"
        skeleton={
          <div className={list}>
            {Array.from({ length: COUNT }, (_, i) => (
              <Skeleton key={i} className="h-9 w-36" />
            ))}
          </div>
        }
        resetKey={market}
      >
        <Starters market={market} />
      </SectionBoundary>
      <p className="text-xs text-muted-foreground">
        Big companies from different sectors, not suggestions to buy.
      </p>
    </div>
  )
}

function Starters({ market }: { market: Market }) {
  const stocks = pickStarters(useMarketQuotes(market), COUNT)
  const add = useWatch()
  const [hasFailed, setFailed] = useState(false)
  return (
    <>
      <div className={list}>
        {stocks.map((stock) => (
          <Button
            key={stock.symbol}
            variant="outline"
            size="lg"
            onClick={() => void add(stock).catch(() => setFailed(true))}
          >
            + {stock.name}
          </Button>
        ))}
      </div>
      {hasFailed && (
        <p role="alert" className="text-sm text-destructive">
          Couldn't save. Your browser may be blocking storage.
        </p>
      )}
    </>
  )
}
