import { formatAmount, formatPercent, formatPrice } from '@/lib/format/numbers'
import { parseSymbol } from '@/lib/market/symbols'
import { Sparkline } from '@/ui-lib/charts/sparkline'
import { Change } from '@/ui-lib/common/change'

import type { BubbleRow } from './bubble-field'

/** What a bubble stands for, at the moment that the story shows. */
export function BubbleCard({
  row,
  rows,
  shown,
}: {
  row: BubbleRow
  /** All stocks of the market */
  rows: BubbleRow[]
  /** Those that have a bubble */
  shown: BubbleRow[]
}) {
  const { stock, price, move, prices, size } = row
  const { ticker, market } = parseSymbol(stock.symbol)
  const pull = (size / rows.reduce((sum, other) => sum + other.size, 0)) * move
  const hasPeers = shown.some((other) => other !== row && other.stock.sector === stock.sector)

  return (
    <div className="grid gap-2.5">
      <div>
        <p className="font-semibold">{stock.name}</p>
        <p className="text-xs text-secondary-foreground">
          {ticker} · {stock.sector}
        </p>
      </div>
      <div className="flex items-end justify-between gap-3">
        <p>
          <span className="block font-mono text-lg font-semibold">
            {formatPrice(price, market)}
          </span>
          <Change ratio={move} />{' '}
          <span className="text-xs text-secondary-foreground">since previous close</span>
        </p>
        {prices.length > 1 && (
          <Sparkline values={prices} label="Price since the open" className="w-20 shrink-0" />
        )}
      </div>
      <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 border-t border-foreground/15 pt-2.5 text-xs">
        <dt className="text-secondary-foreground">Company value</dt>
        <dd className="text-right font-mono">
          {formatAmount(stock.sharesOutstanding * price, market)}
        </dd>
        <dt className="text-secondary-foreground">Effect on all {rows.length} stocks together</dt>
        <dd className="text-right font-mono">{formatPercent(pull)}</dd>
      </dl>
      {hasPeers && (
        <p className="border-t border-foreground/15 pt-2.5 text-xs text-secondary-foreground">
          The other bright bubbles are also in {stock.sector}.
        </p>
      )}
    </div>
  )
}
