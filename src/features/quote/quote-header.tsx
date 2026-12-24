import { useDeferredValue, type ReactNode } from 'react'

import { useLiveCandles } from '@/data/queries/candles'
import { useLiveQuotes } from '@/data/queries/quotes'
import { direction, formatPercent, formatPrice, formatPriceMove } from '@/lib/format/numbers'
import { formatQuoteTime } from '@/lib/format/times'
import { dayChange } from '@/lib/market/overview'
import { yearRange } from '@/lib/market/ranges'
import type { Stock } from '@/lib/schemas/market-data'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { cn } from '@/ui-lib/utils'

import { arrow, colour, layout } from './layout'
import { QuoteSkeleton } from './quote-header-skeleton'
import { RangeBar, RangeBarSkeleton } from './range-bar'

interface QuoteHeaderProps {
  stock: Stock
  /** Controls for the stock, such as a watchlist button */
  action?: (stock: Stock) => ReactNode
}

/** The top of a stock page: what the stock is, its live price, and its day and year ranges. */
export function QuoteHeader({ stock, action }: QuoteHeaderProps) {
  // Deferred as a whole, so a name never stands above the price of another stock
  const shown = useDeferredValue(stock)
  const isChanging = shown.symbol !== stock.symbol
  return (
    <section
      aria-label="Quote"
      aria-busy={isChanging}
      className={cn(layout.header, 'transition-opacity', isChanging && 'opacity-50')}
    >
      <div className={layout.identity}>
        <p className="flex flex-wrap items-center gap-2.5 text-sm text-muted-foreground">
          <span className="rounded-md border border-input bg-secondary px-2 py-0.5 font-mono text-xs text-foreground">
            {shown.symbol}
          </span>
          {shown.sector}
        </p>
        <h1 className="text-3xl font-bold tracking-tight">{shown.name}</h1>
      </div>
      <SectionBoundary
        errorTitle="Couldn't load the price"
        skeleton={<QuoteSkeleton />}
        resetKey={shown.symbol}
      >
        <LiveQuote stock={shown} />
      </SectionBoundary>
      {action && <div className={layout.actions}>{action(shown)}</div>}
    </section>
  )
}

function LiveQuote({ stock: { symbol, market } }: { stock: Stock }) {
  const quote = useLiveQuotes([symbol])[0]!
  const { price, previousClose, open, low, high, time } = quote
  const change = dayChange(quote)
  const way = direction(change)
  return (
    <>
      <div className={layout.price}>
        <p className="font-mono text-4xl font-semibold tracking-tight">
          {formatPrice(price, market)}
        </p>
        <p className={cn('font-mono text-lg font-semibold', colour[way])}>
          <span aria-hidden>{arrow[way]}</span>
          {formatPriceMove(price - previousClose, market)} ({formatPercent(change)})
        </p>
        <p className="text-xs text-muted-foreground">Updated {formatQuoteTime(time, market)}</p>
      </div>
      <div className={layout.ranges}>
        <RangeBar
          label="Day range"
          term="dayRange"
          change={price / open - 1}
          since="since open"
          price={price}
          low={low}
          high={high}
          market={market}
        />
        {/* Needs a year of candles, so it can arrive later than the price or fail on its own */}
        <SectionBoundary
          errorTitle="Couldn't load the 52-week range"
          skeleton={<RangeBarSkeleton />}
          resetKey={symbol}
        >
          <YearRange symbol={symbol} market={market} />
        </SectionBoundary>
      </div>
    </>
  )
}

function YearRange({ symbol, market }: Pick<Stock, 'symbol' | 'market'>) {
  // The same candles as the daily chart, so the two share one request
  const range = yearRange(useLiveCandles(symbol, '1D'))
  return (
    range && (
      <RangeBar
        label="52-week range"
        term="yearRange"
        since="in a year"
        hideSince
        {...range}
        market={market}
      />
    )
  )
}
