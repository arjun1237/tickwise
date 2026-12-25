import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { formatPrice } from '@/lib/format/numbers'
import type { QuotedStock } from '@/lib/market/overview'
import type { Stock } from '@/lib/schemas/market-data'
import { Skeleton } from '@/ui-lib/primitives/skeleton'
import { cn } from '@/ui-lib/utils'

import { listHeight, ROWS, rowHeight } from './layout'

/** A control for a stock, such as a watchlist button */
export type StockAction = (stock: Stock) => ReactNode

/** One stock in a list. All of the row opens its page. */
export function StockRow({
  row: { stock, quote },
  note,
  figure,
  action,
}: {
  row: QuotedStock
  /** What stands out about it. Takes the place of the symbol. */
  note?: string
  /** Below the price */
  figure: ReactNode
  action?: StockAction
}) {
  return (
    <li className={cn('relative flex items-center gap-2 px-4 text-sm hover:bg-accent', rowHeight)}>
      <Link
        to="/stocks/$symbol"
        params={{ symbol: stock.symbol }}
        // Stretched over the row, so all of it can be clicked
        className="grid min-w-0 flex-1 outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-ring"
      >
        <span className="truncate font-medium">{stock.name}</span>
        <span className={cn('truncate text-xs', !note && 'text-muted-foreground')}>
          {note ?? stock.symbol}
        </span>
      </Link>
      <div className="grid shrink-0 text-right">
        <span className="font-mono">{formatPrice(quote.price, stock.market)}</span>
        {figure}
      </div>
      {action && <div className="relative -mr-2">{action(stock)}</div>}
    </li>
  )
}

export function StockRowsSkeleton() {
  return (
    <div className={listHeight}>
      {Array.from({ length: ROWS }, (_, i) => (
        <div key={i} className={cn('flex items-center justify-between px-4', rowHeight)}>
          <Skeleton className="h-8 w-36" />
          <Skeleton className="h-8 w-20" />
        </div>
      ))}
    </div>
  )
}

export function NoStocks({ children }: { children: string }) {
  return (
    <p className="grid min-h-72 flex-1 place-content-center px-4 text-center text-sm text-muted-foreground">
      {children}
    </p>
  )
}
