import type { ReactNode } from 'react'

import {
  formatGrowth,
  formatPrice,
  formatRatio,
  formatRoughShare,
  formatShare,
} from '@/lib/format/numbers'
import { formatFinancialYear } from '@/lib/format/times'
import { explain } from '@/lib/glossary'
import type { FinancialYear } from '@/lib/schemas/fundamentals'
import type { Market } from '@/lib/schemas/market-data'
import { returnAt, worthOf, type Assumptions, type Basis } from '@/lib/valuation/what-if'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { cn } from '@/ui-lib/utils'

import { againstPrice, formatRough, formatYearly } from './wording'

const NUDGE = 0.02

/** What the assumptions make a share worth, and how that is worked out. */
export function Outcome({
  basis,
  latest,
  price,
  market,
  assumptions,
  isTouched,
}: {
  basis: Basis
  latest: FinancialYear
  price: number
  market: Market
  assumptions: Assumptions
  /** Whether the user moved something. Until then the growth follows the price. */
  isTouched: boolean
}) {
  const { growth, endPe, wanted, span } = assumptions
  const worth = worthOf(basis, assumptions)
  const earned = returnAt(basis, price, assumptions)
  const money = (amount: number) => formatRough(amount, market, worth.today)
  const nudged = (by: number) =>
    money(worthOf(basis, { ...assumptions, growth: growth + by }).today)
  return (
    <div className="flex flex-col gap-4 rounded-xl border bg-inset p-4 text-sm">
      <div className="grid gap-1">
        <div className="flex items-center gap-1">
          <h3 className="text-xs text-muted-foreground">Worth today, if all of this came true</h3>
          <HelpTip terms={explain('dcf')} />
        </div>
        {/* Only read out after a change, as before that it follows every tick of the price */}
        <p aria-live={isTouched ? 'polite' : 'off'} className="font-mono text-2xl font-semibold">
          {money(worth.today)}
        </p>
        <p>
          {isTouched
            ? `That is ${againstPrice(worth.today, price)} of ${formatPrice(price, market)}.`
            : 'The same as the price now, because it starts at the growth that the price counts on. Move a slider to see what changes.'}
        </p>
      </div>
      {isTouched && earned !== null && (
        <p className="text-secondary-foreground">
          Someone who buys at the price now would earn{' '}
          <strong className="font-semibold">{formatYearly(earned)}</strong>, dividends included.
        </p>
      )}
      <p className="text-secondary-foreground">
        <strong className="font-semibold">Small changes matter:</strong> with growth 2 points lower
        or higher, it would be {nudged(-NUDGE)} or {nudged(NUDGE)}.
      </p>
      <div>
        <h3 className="pb-2 text-xs text-muted-foreground">Step by step, per share</h3>
        <dl className="text-xs">
          <Step name={`Profit in ${formatFinancialYear(latest.endDate)}`}>
            {formatPrice(basis.earnings, market)}
          </Step>
          <Step name={`After ${span} years of ${formatGrowth(growth)}`}>
            {formatPrice(worth.endEarnings, market)}
          </Step>
          <Step name={`Share price then, at a P/E of ${formatRatio(endPe)}`}>
            {money(worth.endPrice)}
          </Step>
          <Step name={`What that is worth today, for ${formatShare(wanted)} a year`}>
            {money(worth.fromPrice)}
          </Step>
          <Step
            name={
              basis.payout === 0
                ? 'Dividends, as it paid none in 5 years'
                : `Dividends, ${formatRoughShare(basis.payout)} of the profit, also in today's worth`
            }
          >
            + {money(worth.fromDividends)}
          </Step>
          <Step name="Worth today" isTotal>
            {money(worth.today)}
          </Step>
        </dl>
      </div>
    </div>
  )
}

function Step({
  name,
  isTotal = false,
  children,
}: {
  name: string
  isTotal?: boolean
  children: ReactNode
}) {
  return (
    <div className={cn('flex justify-between gap-4 border-t py-2', isTotal && 'font-semibold')}>
      <dt>{name}</dt>
      <dd className="font-mono whitespace-nowrap">{children}</dd>
    </div>
  )
}
