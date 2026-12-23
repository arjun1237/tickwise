import { useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useDeferredValue } from 'react'

import { useLiveQuotes } from '@/data/queries/quotes'
import { stocksQuery } from '@/data/queries/stocks'
import { useWatchlist } from '@/data/storage/watchlist'
import { formatCount, formatPrice } from '@/lib/format/numbers'
import { markets } from '@/lib/market/markets'
import { dayChange } from '@/lib/market/overview'
import { parseSymbol } from '@/lib/market/symbols'
import { marketSchema, type Market } from '@/lib/schemas/market-data'
import { Change } from '@/ui-lib/common/change'
import { Panel } from '@/ui-lib/common/panel'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'

import { WatchButton } from './watch-button'
import { WatchlistSkeleton } from './watchlist-skeleton'

/** The watched stocks of both markets, with `market` first. */
export function Watchlist({ market }: { market: Market }) {
  return (
    <SectionBoundary errorTitle="Couldn't open your watchlist" skeleton={<WatchlistSkeleton />}>
      <WatchedMarkets first={market} />
    </SectionBoundary>
  )
}

function WatchedMarkets({ first }: { first: Market }) {
  // Not a suspense query: this one reads the browser's own storage
  const symbols = useWatchlist()
  if (!symbols) return <WatchlistSkeleton />
  if (symbols.length === 0) {
    return (
      <div className="grid justify-items-center gap-2 rounded-xl border bg-card px-4 py-16 text-center">
        <p className="font-semibold">You aren't watching any stocks yet</p>
        <p className="max-w-prose text-sm text-muted-foreground">
          Search for a stock, open it and choose “Add to watchlist”, or press the star beside a
          stock on the{' '}
          <Link to="/" className="text-primary underline underline-offset-4">
            Markets
          </Link>{' '}
          page.
        </p>
      </div>
    )
  }

  const order = [first, ...marketSchema.options.filter((market) => market !== first)]
  return (
    <div className="grid grid-cols-1 gap-4">
      {order.map((market) => {
        const watched = symbols.filter((symbol) => parseSymbol(symbol).market === market)
        if (watched.length === 0) return null
        return (
          <Panel key={market} title={markets[market].name}>
            <SectionBoundary
              errorTitle="Couldn't load the prices"
              skeleton={<WatchlistSkeleton rows={watched.length} />}
            >
              <WatchedStocks market={market} symbols={watched} />
            </SectionBoundary>
          </Panel>
        )
      })}
    </div>
  )
}

const cell = 'px-4 py-2.5 text-right font-mono whitespace-nowrap'
const heading = 'px-4 py-2 text-right font-medium'

function WatchedStocks({ market, symbols }: { market: Market; symbols: string[] }) {
  const { data: stocks } = useSuspenseQuery(stocksQuery(market))
  // Deferred, so the rows stay visible while the prices of a new selection load
  const loaded = useDeferredValue(symbols.join()).split(',')
  // A stock that Tickwise no longer covers has no quotes to ask for
  const covered = loaded.flatMap((symbol) => stocks.find((stock) => stock.symbol === symbol) ?? [])
  const quotes = useLiveQuotes(covered.map(({ symbol }) => symbol))

  return (
    <table className="w-full text-sm">
      <thead className="text-xs text-muted-foreground">
        <tr className="border-b">
          <th className="px-4 py-2 text-left font-medium">Stock</th>
          <th className={heading}>Price</th>
          <th className={heading}>Today</th>
          <th className={`${heading} hidden md:table-cell`}>Low</th>
          <th className={`${heading} hidden md:table-cell`}>High</th>
          <th className={`${heading} hidden md:table-cell`}>Volume</th>
          <th className="w-12">
            <span className="sr-only">Remove</span>
          </th>
        </tr>
      </thead>
      <tbody className="divide-y">
        {covered.map((stock, i) => {
          const quote = quotes[i]!
          if (!symbols.includes(stock.symbol)) return null
          return (
            <tr key={stock.symbol} className="h-14 hover:bg-accent">
              <th scope="row" className="w-full max-w-0 px-4 text-left font-medium">
                <Link
                  to="/stocks/$symbol"
                  params={{ symbol: stock.symbol }}
                  className="grid outline-none hover:underline focus-visible:underline"
                >
                  <span className="truncate">{stock.name}</span>
                  <span className="truncate text-xs font-normal text-muted-foreground">
                    {stock.symbol}
                  </span>
                </Link>
              </th>
              <td className={cell}>{formatPrice(quote.price, market)}</td>
              <td className={cell}>
                <Change ratio={dayChange(quote)} />
              </td>
              <td className={`${cell} hidden md:table-cell`}>{formatPrice(quote.low, market)}</td>
              <td className={`${cell} hidden md:table-cell`}>{formatPrice(quote.high, market)}</td>
              <td className={`${cell} hidden md:table-cell`}>
                {formatCount(quote.volume, market)}
              </td>
              <td className="pr-2">
                <WatchButton stock={stock} />
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
