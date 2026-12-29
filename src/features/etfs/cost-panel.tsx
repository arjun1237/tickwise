import { useState } from 'react'

import { useEtfProfile } from '@/data/queries/etf'
import { formatCost, formatFee, formatRoundMoney, formatShare } from '@/lib/format/numbers'
import { formatDate } from '@/lib/format/times'
import { explain } from '@/lib/glossary'
import { markets } from '@/lib/market/markets'
import type { Etf } from '@/lib/schemas/market-data'
import { parseAmount } from '@/lib/signals/risk'
import {
  COMPARED_FEE,
  costOfFee,
  costYears,
  growthLimits,
  START_GROWTH,
} from '@/lib/valuation/fund-cost'
import { usePreferences } from '@/stores/preferences'
import { useRiskStore } from '@/stores/risk'
import { ChangingPanel } from '@/ui-lib/common/changing-panel'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { MoneyField } from '@/ui-lib/common/money-field'
import { SliderField } from '@/ui-lib/common/slider-field'
import { Skeleton } from '@/ui-lib/primitives/skeleton'

/** The years that the sentence above the table is about */
const LONG = 20
const columns = 'grid grid-cols-1 gap-x-8 gap-y-5 p-4 text-sm md:grid-cols-2'

/** What the fee of an ETF takes from the user's own money over the years. */
export function EtfCostPanel({ etf }: { etf: Etf }) {
  // Here and not further down, so it stays while another ETF loads
  const [growth, setGrowth] = useState(START_GROWTH)
  return (
    <ChangingPanel
      item={etf}
      itemKey={({ symbol }) => symbol}
      title="What it costs you"
      help={<HelpTip terms={explain('fundFee')} />}
      errorTitle="Couldn't load the costs"
      skeleton={
        <div className={columns}>
          <Skeleton className="h-70" />
          <Skeleton className="h-70" />
        </div>
      }
    >
      {(shown) => <Cost etf={shown} growth={growth} onGrowthChange={setGrowth} />}
    </ChangingPanel>
  )
}

function Cost({
  etf: { symbol, market },
  growth,
  onGrowthChange,
}: {
  etf: Etf
  growth: number
  onGrowthChange: (growth: number) => void
}) {
  const { yearlyFee, feeFrom } = useEtfProfile(symbol)
  const level = usePreferences((state) => state.level)
  // The same amount as in the risk check
  const invest = useRiskStore((state) => state.amounts[market].invest)
  const change = useRiskStore((state) => state.change)
  const cost = (fee: number, years: number) =>
    invest === null ? '–' : formatCost(costOfFee(invest, fee, growth, years).cost, market)
  return (
    <div className={columns}>
      <div className="grid content-start gap-4">
        <div className="grid gap-1.5">
          <p className="text-xl font-semibold">
            <span className="font-mono">{formatFee(yearlyFee)}</span> of your money a year
          </p>
          <p aria-live="polite" className="text-secondary-foreground">
            {invest === null ? (
              'Enter an amount to see what that is in money.'
            ) : (
              <>
                With {formatRoundMoney(invest, market)}, that is {cost(yearlyFee, 1)} in the first
                year and{' '}
                <strong className="font-semibold text-foreground">
                  {cost(yearlyFee, LONG)} over {LONG} years
                </strong>
                , including the growth that this money would have had.
              </>
            )}
          </p>
        </div>
        {/* A new market has its own currency and amount */}
        <MoneyField
          key={market}
          label="Amount to invest once"
          value={invest}
          sign={formatRoundMoney(0, market).replace('0', '')}
          locale={markets[market].locale}
          parse={parseAmount}
          onChange={(amount) => change(market, { invest: amount })}
        />
        <SliderField
          label="Growth before the fee"
          help={<HelpTip terms={explain('growthBeforeFee')} />}
          value={growth}
          text={`${formatShare(growth)} a year`}
          {...growthLimits}
          onChange={onGrowthChange}
          note={
            level === 'beginner'
              ? 'Your assumption, not a forecast. Nobody knows it, and some years are negative.'
              : undefined
          }
        />
      </div>
      <div className="grid content-start gap-3">
        <table className="w-full">
          <caption className="pb-2 text-left text-xs text-muted-foreground">
            What the fee has taken by then, beside a fund that charges {formatFee(COMPARED_FEE)}
          </caption>
          <thead className="text-xs text-muted-foreground">
            <tr className="[&_th]:py-1.5 [&_th]:text-right [&_th]:font-normal">
              <th scope="col" className="text-left!">
                After
              </th>
              <th scope="col">This ETF</th>
              <th scope="col">{formatFee(COMPARED_FEE)} fee</th>
            </tr>
          </thead>
          <tbody className="[&_td]:border-t [&_td]:py-2 [&_td]:text-right [&_td]:font-mono [&_th]:border-t [&_th]:py-2 [&_th]:text-left [&_th]:font-normal">
            {costYears.map((years) => (
              <tr key={years}>
                <th scope="row">
                  {years} {years === 1 ? 'year' : 'years'}
                </th>
                <td className="font-semibold">{cost(yearlyFee, years)}</td>
                <td>{cost(COMPARED_FEE, years)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-xs text-muted-foreground">
          The fee itself is real, looked up on {formatDate(Date.parse(feeFrom))}. Funds change it,
          so check the page of the fund house. Not included: what your broker charges, taxes, and
          the gap between the prices of buyers and sellers.
        </p>
      </div>
    </div>
  )
}
