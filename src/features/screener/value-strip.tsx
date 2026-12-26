import type { Market } from '@/lib/schemas/market-data'
import { passes, spreadOf, type Filter, type Measured } from '@/lib/screener/filters'
import { formatValue } from '@/lib/screener/words'
import { cn } from '@/ui-lib/utils'

/** Where the stocks of the market stand on one figure, to choose a limit that makes sense. */
export function ValueStrip({
  filter,
  stocks,
  market,
}: {
  filter: Filter
  stocks: Measured[]
  market: Market
}) {
  const { kind } = filter
  const spread = spreadOf(kind, stocks)
  if (!spread) return null
  const width = spread.highest - spread.lowest || 1
  const figures = [
    ['Lowest', spread.lowest],
    ['Middle', spread.middle],
    ['Highest', spread.highest],
  ] as const
  return (
    <div className="grid gap-1">
      {/* Tall marks pass and short ones don't, so it also works without colour */}
      <div aria-hidden className="relative mx-0.5 h-4">
        <span className="absolute inset-x-0 top-1/2 h-px bg-border" />
        {stocks.map((stock) => {
          const value = stock.values[kind]
          if (value === null) return null
          return (
            <span
              key={stock.stock.symbol}
              className={cn(
                'absolute top-1/2 w-0.5 -translate-x-1/2 -translate-y-1/2 rounded-full',
                passes(filter, stock) ? 'h-4 bg-primary' : 'h-1.5 bg-muted-foreground',
              )}
              style={{ left: `${((value - spread.lowest) / width) * 100}%` }}
            />
          )
        })}
      </div>
      <dl className="flex justify-between gap-2 text-2xs text-muted-foreground">
        {figures.map(([name, value]) => (
          <div key={name} className="flex flex-wrap gap-x-1 last:justify-end">
            <dt>{name}</dt>
            <dd className="font-mono whitespace-nowrap">{formatValue(kind, value, market)}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
