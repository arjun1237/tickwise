import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { useMarketQuotes } from '@/data/queries/market-quotes'
import { formatPrice } from '@/lib/format/numbers'
import { dayChange, topMovers } from '@/lib/market/overview'
import type { Market, Stock } from '@/lib/schemas/market-data'
import { Change } from '@/ui-lib/common/change'
import { Panel } from '@/ui-lib/common/panel'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { Skeleton } from '@/ui-lib/primitives/skeleton'

const ROWS = 6
/** Six rows, or more height when a neighbour is taller. The rows then share it. */
const listHeight = 'flex min-h-72 flex-1 flex-col'

const lists = {
  gainers: { title: 'Top gainers', empty: 'No stock is up today.' },
  losers: { title: 'Top losers', empty: 'No stock is down today.' },
}

interface TopMoversProps {
  market: Market
  list: keyof typeof lists
  /** A control for each row, such as a watchlist button */
  action?: (stock: Stock) => ReactNode
}

/** The stocks that rose or fell most today. */
export function TopMovers(props: TopMoversProps) {
  return (
    <Panel title={lists[props.list].title}>
      <SectionBoundary
        errorTitle="Couldn't load the prices"
        skeleton={<MoversSkeleton />}
        resetKey={props.market}
      >
        <Movers {...props} />
      </SectionBoundary>
    </Panel>
  )
}

function Movers({ market, list, action }: TopMoversProps) {
  const rows = topMovers(useMarketQuotes(market), ROWS)[list]
  if (rows.length === 0) {
    return (
      <p className="grid min-h-72 flex-1 place-content-center text-sm text-muted-foreground">
        {lists[list].empty}
      </p>
    )
  }
  return (
    <ul className={listHeight}>
      {rows.map(({ stock, quote }) => (
        <li
          key={stock.symbol}
          className="relative flex max-h-16 min-h-12 flex-1 items-center gap-2 px-4 text-sm hover:bg-accent"
        >
          <Link
            to="/stocks/$symbol"
            params={{ symbol: stock.symbol }}
            // Stretched over the row, so all of it can be clicked
            className="grid min-w-0 flex-1 outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-ring"
          >
            <span className="truncate font-medium">{stock.name}</span>
            <span className="truncate text-xs text-muted-foreground">{stock.symbol}</span>
          </Link>
          <div className="grid shrink-0 text-right">
            <span className="font-mono">{formatPrice(quote.price, market)}</span>
            <Change ratio={dayChange(quote)} className="text-xs" />
          </div>
          {action && <div className="relative -mr-2">{action(stock)}</div>}
        </li>
      ))}
    </ul>
  )
}

function MoversSkeleton() {
  return (
    <div className={listHeight}>
      {Array.from({ length: ROWS }, (_, i) => (
        <div key={i} className="flex max-h-16 min-h-12 flex-1 items-center justify-between px-4">
          <Skeleton className="h-8 w-36" />
          <Skeleton className="h-8 w-20" />
        </div>
      ))}
    </div>
  )
}
