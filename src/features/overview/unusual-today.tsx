import { Link } from '@tanstack/react-router'

import { useMarketYear } from '@/data/queries/year'
import { explain } from '@/lib/glossary'
import { dayChange, topMovers } from '@/lib/market/overview'
import { unusualMoves } from '@/lib/market/past-year'
import type { Market } from '@/lib/schemas/market-data'
import { Change } from '@/ui-lib/common/change'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { Skeleton } from '@/ui-lib/primitives/skeleton'

import { ROWS } from './layout'

/** From this share of all stocks, it is the market that is unusual and not a few companies. */
const MANY = 0.2
/** Stocks named in the sentence */
const NAMED = 3

/** Sums up how unusual the day is, and names the rare moves that the lists above leave out. */
export function UnusualToday({ market }: { market: Market }) {
  return (
    <section
      aria-labelledby="unusual-today"
      className="flex flex-wrap items-baseline gap-x-4 gap-y-1 rounded-xl border bg-card px-4 py-3 text-sm"
    >
      <div className="flex items-center gap-1.5">
        <h2 id="unusual-today" className="font-semibold">
          Unusual today
        </h2>
        <HelpTip terms={explain('unusualMove')} />
      </div>
      <SectionBoundary
        errorTitle="Couldn't load the past year"
        skeleton={<Skeleton className="h-5 w-full max-w-md" />}
        resetKey={market}
      >
        <Summary market={market} />
      </SectionBoundary>
    </section>
  )
}

function Summary({ market }: { market: Market }) {
  const { year, rows } = useMarketYear(market)
  const unusual = unusualMoves(rows, year.times)
  if (unusual.size === 0) {
    return (
      <p className="text-secondary-foreground">
        Nothing. All {rows.length} stocks are moving about as much as they usually do.
      </p>
    )
  }

  const { gainers, losers } = topMovers(rows, ROWS)
  const listed = new Set([...gainers, ...losers].map(({ stock }) => stock.symbol))
  const others = rows.filter(({ stock: { symbol } }) => unusual.has(symbol) && !listed.has(symbol))
  const isBroad = unusual.size >= rows.length * MANY
  return (
    <p className="text-secondary-foreground">
      {isBroad && 'Much of the market is moving more than usual. '}
      {unusual.size} of {rows.length} stocks moved at least twice as far as on a usual day.
      {others.length > 0 && (
        <>
          {' '}
          Not in the lists above:{' '}
          {others.slice(0, NAMED).map(({ stock, quote }, i) => (
            <span key={stock.symbol}>
              {i > 0 && ', '}
              <Link
                to="/stocks/$symbol"
                params={{ symbol: stock.symbol }}
                className="rounded-sm text-foreground underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {stock.name}
              </Link>{' '}
              <Change ratio={dayChange(quote)} className="text-xs" />
            </span>
          ))}
          {others.length > NAMED && ` and ${others.length - NAMED} more`}.
        </>
      )}
    </p>
  )
}
