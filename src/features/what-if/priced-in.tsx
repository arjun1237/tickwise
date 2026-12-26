import { formatGrowth, formatRatio, formatShare } from '@/lib/format/numbers'
import { explain } from '@/lib/glossary'
import type { FinancialYear } from '@/lib/schemas/fundamentals'
import type { Stock } from '@/lib/schemas/market-data'
import {
  compareGrowth,
  pastGrowth,
  selfFundedGrowth,
  type Assumptions,
  type Basis,
} from '@/lib/valuation/what-if'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { Skeleton } from '@/ui-lib/primitives/skeleton'
import { cn } from '@/ui-lib/utils'

import { answerHeight, columns, peersHeight } from './layout'
import { PeerGrowth } from './peer-growth'
import { profitMove } from './wording'

const pastWords = {
  faster: 'That is faster than its own past',
  slower: 'That is slower than its own past',
  similar: 'That is about as fast as its own past',
}

/** The growth that today's price needs, beside what the company and others have managed. */
export function PricedIn({
  stock,
  years,
  basis,
  growth,
  assumptions: { endPe, wanted, span },
}: {
  stock: Stock
  years: FinancialYear[]
  basis: Basis
  /** Nothing if no believable growth explains the price */
  growth: number | null
  assumptions: Assumptions
}) {
  const past = pastGrowth(years)
  const ownFunds = stock.sector === 'Financials' ? selfFundedGrowth(years, basis) : null
  const conditions = `This takes a P/E of ${formatRatio(endPe)} at the end and a return of ${formatShare(wanted)} a year for you.`
  if (growth === null) {
    return (
      <div className={cn('grid content-start gap-1.5', answerHeight)}>
        <p className="text-xl font-semibold">No usual growth explains today&apos;s price</p>
        <p className="text-sm text-secondary-foreground">
          The last yearly profit is tiny beside the price, so a growth rate says nothing here.{' '}
          {conditions}
        </p>
      </div>
    )
  }
  return (
    <div className={cn(columns, 'text-sm')}>
      <div className={cn('grid content-start gap-1.5', answerHeight)}>
        <p className="text-xl font-semibold text-balance">
          Today&apos;s price counts on {profitMove(growth)} for {span} years
        </p>
        <p className="text-secondary-foreground">
          {conditions} <HelpTip terms={explain('growthInPrice')} className="align-text-bottom" />
        </p>
      </div>
      <div className="grid content-start gap-3 text-secondary-foreground">
        <p>
          {past ? (
            <>
              <strong className="font-semibold">
                {pastWords[compareGrowth(growth, past.growth)]}:
              </strong>{' '}
              {formatGrowth(past.growth)} a year over the last {past.span} years.
            </>
          ) : (
            'It has too few years with a profit to compare this with its own past.'
          )}
        </p>
        <SectionBoundary
          errorTitle="Couldn't load the other stocks"
          skeleton={<Skeleton className={peersHeight} />}
          resetKey={stock.market}
        >
          <PeerGrowth stock={stock} growth={growth} />
        </SectionBoundary>
        {ownFunds !== null && (
          <p>
            <strong className="font-semibold">For a financial company:</strong> the profit it keeps
            pays for about {formatGrowth(ownFunds)} a year{' '}
            <HelpTip terms={explain('selfFundedGrowth')} className="align-text-bottom" />. Growing
            faster for long usually takes new shares. One year of bad loans can also wipe out the
            profit that this counts on.
          </p>
        )}
      </div>
    </div>
  )
}
