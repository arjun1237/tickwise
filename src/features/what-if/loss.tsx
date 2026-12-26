import { useState } from 'react'

import { formatPrice, formatRatio, formatShare } from '@/lib/format/numbers'
import { formatFinancialYear } from '@/lib/format/times'
import { parseSymbol } from '@/lib/market/symbols'
import type { FinancialYear } from '@/lib/schemas/fundamentals'
import { profitNeeded, resolvePe, type ChosenPe, type KnownPe } from '@/lib/valuation/what-if'
import { useWhatIfStore } from '@/stores/what-if'

import { DemandControls, EndPeSlider } from './controls'
import { columns } from './layout'
import { formatRough } from './wording'

/** Where to start without any P/E to go by: neither high nor low */
const ANY_PE = 20

/** A loss can't grow into a profit at a yearly rate, so this shows the profit the price needs. */
export function LossCase({
  symbol,
  years,
  price,
  known,
}: {
  symbol: string
  years: FinancialYear[]
  price: number
  known: KnownPe[]
}) {
  const { market } = parseSymbol(symbol)
  const { wanted, span } = useWhatIfStore()
  const [chosenPe, setChosenPe] = useState<ChosenPe | null>(null)
  const endPe = resolvePe(chosenPe, known) ?? ANY_PE
  const demands = { endPe, wanted: wanted[market], span }
  const needed = profitNeeded(price, demands)
  const latest = years.at(-1)!
  const best = years.reduce((a, b) => (b.earningsPerShare > a.earningsPerShare ? b : a))
  const isLoss = latest.earningsPerShare < 0
  return (
    <div className={columns}>
      <div className="grid content-start gap-3 text-sm">
        <p className="text-xl font-semibold text-balance">
          Today&apos;s price counts on a profit of {formatRough(needed, market)} per share in {span}{' '}
          years
        </p>
        <p className="text-secondary-foreground">
          That would make the share worth its price now at a P/E of {formatRatio(endPe)}, with a
          return of {formatShare(wanted[market])} a year for you and no dividends on the way.
        </p>
        <p className="text-secondary-foreground">
          <strong className="font-semibold">Where it is now:</strong> a{' '}
          {isLoss
            ? `loss of ${formatPrice(-latest.earningsPerShare, market)}`
            : `profit of ${formatPrice(0, market)}`}{' '}
          per share in {formatFinancialYear(latest.endDate)}.{' '}
          {best.earningsPerShare > 0
            ? `Its best year here was ${formatFinancialYear(best.endDate)}, with a profit of ${formatPrice(best.earningsPerShare, market)}.`
            : 'It has not made a profit in any of the years here.'}
        </p>
        <p className="text-secondary-foreground">
          There is no growth rate and no worth for a company without a profit: a loss that grows is
          only a bigger loss. It may also have to sell new shares on the way, and each share then
          gets a smaller part.
        </p>
      </div>
      <div className="grid content-start gap-5">
        <EndPeSlider value={endPe} chosen={chosenPe} known={known} onChange={setChosenPe} />
        <DemandControls symbol={symbol} />
      </div>
    </div>
  )
}
