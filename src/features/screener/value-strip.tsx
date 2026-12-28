import type { Market } from '@/lib/schemas/market-data'
import { passes, spreadOf, valueOf, type Filter, type Measured } from '@/lib/screener/filters'
import { formatValue } from '@/lib/screener/words'
import { MarkStrip } from '@/ui-lib/charts/mark-strip'

/** Where the stocks or ETFs of the market stand on one figure, to choose a limit that makes sense. */
export function ValueStrip({
  filter,
  all,
  market,
}: {
  filter: Filter
  all: Measured[]
  market: Market
}) {
  const { kind } = filter
  const spread = spreadOf(kind, all)
  if (!spread) return null
  const figures = [
    ['Lowest', spread.lowest],
    ['Middle', spread.middle],
    ['Highest', spread.highest],
  ] as const
  return (
    <div className="grid gap-1">
      <MarkStrip
        marks={all.flatMap((measured) => {
          const value = valueOf(measured, kind)
          if (value === null) return []
          return [{ id: measured.instrument.symbol, value, isTall: passes(filter, measured) }]
        })}
      />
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
