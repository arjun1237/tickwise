import { useSuspenseQuery } from '@tanstack/react-query'

import { useLiveQuotes } from '@/data/queries/quotes'
import { stocksQuery } from '@/data/queries/stocks'
import { formatPrice } from '@/lib/format/numbers'
import { dayChange } from '@/lib/market/overview'
import { parseSymbol } from '@/lib/market/symbols'
import { Change } from '@/ui-lib/common/change'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { Skeleton } from '@/ui-lib/primitives/skeleton'

/** The live price of a stock, its move today and its sector, in one line below its name. */
export const StockInfo = ({ symbol }: { symbol: string }) => (
  <SectionBoundary
    errorTitle="Couldn't load the price"
    skeleton={<Skeleton className="h-[1.25rem] w-56" />}
    resetKey={symbol}
  >
    <Info symbol={symbol} />
  </SectionBoundary>
)

function Info({ symbol }: { symbol: string }) {
  const { market } = parseSymbol(symbol)
  const { data: stocks } = useSuspenseQuery(stocksQuery(market))
  const quote = useLiveQuotes([symbol])[0]!
  const sector = stocks.find((stock) => stock.symbol === symbol)?.sector
  return (
    <p className="text-sm text-muted-foreground">
      <span className="font-mono font-semibold text-foreground">
        {formatPrice(quote.price, market)}
      </span>{' '}
      <Change ratio={dayChange(quote)} /> today{sector && ` · ${sector}`}
    </p>
  )
}
