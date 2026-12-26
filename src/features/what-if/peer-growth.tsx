import { useCompanies } from '@/data/queries/ratios'
import { formatGrowth } from '@/lib/format/numbers'
import type { Stock } from '@/lib/schemas/market-data'
import { MarkStrip } from '@/ui-lib/charts/mark-strip'

const places = { IN: 'Indian', US: 'US' }

/** How many other stocks of the market have lately grown as fast as the price counts on. */
export function PeerGrowth({ stock, growth }: { stock: Stock; growth: number }) {
  const known = useCompanies(stock.market).flatMap(({ symbol, ratios: { earningsGrowth } }) =>
    earningsGrowth === null || symbol === stock.symbol
      ? []
      : [{ id: symbol, value: earningsGrowth, isTall: earningsGrowth >= growth }],
  )
  if (known.length === 0) return null
  const values = known.map(({ value }) => value)
  const fast = known.filter(({ isTall }) => isTall).length
  return (
    <div className="grid gap-1.5">
      <p>
        <strong className="font-semibold">
          {fast === 0 ? 'None' : fast} of the {known.length} other {places[stock.market]} stocks
          here
        </strong>{' '}
        grew at least that fast over the last 3 years. Keeping it up for longer is harder.
      </p>
      <MarkStrip marks={known} />
      <p aria-hidden className="flex justify-between font-mono text-2xs text-muted-foreground">
        <span>{formatGrowth(Math.min(...values))}</span>
        <span className="font-sans">Tall marks grew that fast</span>
        <span>{formatGrowth(Math.max(...values))}</span>
      </p>
    </div>
  )
}
