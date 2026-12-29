import { useDeferredValue, type ReactNode } from 'react'

import { useLiveCandles } from '@/data/queries/candles'
import { useLiveQuotes } from '@/data/queries/quotes'
import {
  direction,
  formatLevel,
  formatLevelMove,
  formatPercent,
  formatPrice,
  formatPriceMove,
} from '@/lib/format/numbers'
import { formatQuoteTime } from '@/lib/format/times'
import { explain, type TermId } from '@/lib/glossary'
import { termsOfIndex, typeLabel, type CoveredInstrument } from '@/lib/market/instruments'
import { dayChange } from '@/lib/market/overview'
import { yearRange } from '@/lib/market/ranges'
import type { Stock } from '@/lib/schemas/market-data'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { cn } from '@/ui-lib/utils'

import { arrow, colour, layout } from './layout'
import { QuoteSkeleton } from './quote-header-skeleton'
import { RangeBar, RangeBarSkeleton } from './range-bar'

interface QuoteHeaderProps<Shown> {
  instrument: Shown
  /** A small control beside its name */
  nameAction?: (instrument: Shown) => ReactNode
  /** Controls for it, such as a watchlist button */
  action?: (instrument: Shown) => ReactNode
}

/** An index has no currency: its level is a plain number. */
const formats = {
  stock: { price: formatPrice, move: formatPriceMove },
  etf: { price: formatPrice, move: formatPriceMove },
  trust: { price: formatPrice, move: formatPriceMove },
  index: { price: formatLevel, move: formatLevelMove },
}

/** What explains the type of anything but a stock. */
function termsOf(instrument: Exclude<CoveredInstrument, Stock>): TermId[] {
  if (instrument.type === 'index') return termsOfIndex(instrument.symbol)
  return [instrument.type === 'etf' ? 'etf' : instrument.kind]
}

/** The top of the page of an instrument: what it is, its live price, and its day and year ranges. */
export function QuoteHeader<Shown extends CoveredInstrument>({
  instrument,
  nameAction,
  action,
}: QuoteHeaderProps<Shown>) {
  // Deferred as a whole, so a name never stands above the price of another stock
  const shown = useDeferredValue(instrument)
  const isChanging = shown.symbol !== instrument.symbol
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
          {shown.type === 'stock' ? (
            shown.sector
          ) : (
            <span className="flex items-center gap-1.5">
              {typeLabel(shown)}
              <HelpTip terms={explain(...termsOf(shown))} />
            </span>
          )}
        </p>
        <div className="flex items-center gap-1.5">
          <h1 className="text-3xl font-bold tracking-tight">{shown.name}</h1>
          {nameAction?.(shown)}
        </div>
      </div>
      <SectionBoundary
        errorTitle="Couldn't load the price"
        skeleton={<QuoteSkeleton />}
        resetKey={shown.symbol}
      >
        <LiveQuote instrument={shown} />
      </SectionBoundary>
      {action && <div className={layout.actions}>{action(shown)}</div>}
    </section>
  )
}

function LiveQuote({ instrument: { symbol, market, type } }: { instrument: CoveredInstrument }) {
  const format = (value: number) => formats[type].price(value, market)
  const quote = useLiveQuotes([symbol])[0]!
  const { price, previousClose, open, low, high, time } = quote
  const change = dayChange(quote)
  const way = direction(change)
  return (
    <>
      <div className={layout.price}>
        <p className="font-mono text-4xl font-semibold tracking-tight">{format(price)}</p>
        <p className={cn('font-mono text-lg font-semibold', colour[way])}>
          <span aria-hidden>{arrow[way]}</span>
          {formats[type].move(price - previousClose, market)} ({formatPercent(change)})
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
          format={format}
        />
        {/* Needs a year of candles, so it can arrive later than the price or fail on its own */}
        <SectionBoundary
          errorTitle="Couldn't load the 52-week range"
          skeleton={<RangeBarSkeleton />}
          resetKey={symbol}
        >
          <YearRange symbol={symbol} format={format} />
        </SectionBoundary>
      </div>
    </>
  )
}

function YearRange({ symbol, format }: { symbol: string; format: (price: number) => string }) {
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
        format={format}
      />
    )
  )
}
