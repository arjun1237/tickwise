import { useSuspenseQuery } from '@tanstack/react-query'
import { useDeferredValue, useState } from 'react'

import { fundamentalsQuery } from '@/data/queries/fundamentals'
import { useLiveQuotes } from '@/data/queries/quotes'
import { formatGrowth } from '@/lib/format/numbers'
import { explain } from '@/lib/glossary'
import type { FinancialYear } from '@/lib/schemas/fundamentals'
import type { Stock } from '@/lib/schemas/market-data'
import {
  basisOf,
  growthInPrice,
  knownPes,
  limits,
  pastGrowth,
  resolvePe,
  worthOf,
  type Basis,
  type ChosenPe,
  type KnownPe,
} from '@/lib/valuation/what-if'
import { usePreferences } from '@/stores/preferences'
import { useWhatIfStore } from '@/stores/what-if'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { Panel } from '@/ui-lib/common/panel'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { SliderField } from '@/ui-lib/common/slider-field'
import { Button } from '@/ui-lib/primitives/button'
import { cn } from '@/ui-lib/utils'

import { DemandControls, EndPeSlider } from './controls'
import { columns } from './layout'
import { LossCase } from './loss'
import { Outcome } from './outcome'
import { PricedIn } from './priced-in'
import { WhatIfSkeleton } from './what-if-skeleton'
import { againstPrice, formatRough, formatYearly } from './wording'

/** What a share would be worth under the user's assumptions, and which ones the price holds. */
export function WhatIfPanel({ stock }: { stock: Stock }) {
  // Deferred, so the old figures stay visible until the new ones have loaded
  const shown = useDeferredValue(stock)
  const isChanging = shown.symbol !== stock.symbol
  return (
    <Panel title="What-if valuation" note="Your assumptions, not a forecast">
      <SectionBoundary
        errorTitle="Couldn't load the what-if valuation"
        skeleton={<WhatIfSkeleton />}
        resetKey={shown.symbol}
      >
        <div
          aria-busy={isChanging}
          className={cn(
            'grid grid-cols-1 gap-6 p-4 transition-opacity',
            isChanging && 'opacity-50',
          )}
        >
          {/* A new stock starts again, as growth and P/E belong to one company */}
          <Content key={shown.symbol} stock={shown} />
          <p className="text-xs text-muted-foreground">
            Not a price target and not advice. It uses profits and dividends, because the data has
            no free cash flow{' '}
            <HelpTip terms={explain('freeCashFlow')} className="align-text-bottom" />. If less cash
            comes in than the profit says, or new shares are sold, a share is worth less than this.
          </p>
        </div>
      </SectionBoundary>
    </Panel>
  )
}

function Content({ stock }: { stock: Stock }) {
  const { symbol } = stock
  const { years, sector } = useSuspenseQuery(fundamentalsQuery(symbol)).data
  const { price } = useLiveQuotes([symbol])[0]!
  const basis = basisOf(years)
  const known = knownPes(price, years, sector)
  if (!basis) return <LossCase {...{ symbol, years, price, known }} />
  return <Calculator {...{ stock, years, price, basis, known }} />
}

function Calculator({
  stock,
  years,
  price,
  basis,
  known,
}: {
  stock: Stock
  years: FinancialYear[]
  price: number
  basis: Basis
  known: KnownPe[]
}) {
  const { symbol, market } = stock
  const level = usePreferences((state) => state.level)
  const { wanted, span } = useWhatIfStore()
  // Null follows the live price: its growth, and the first P/E that is known
  const [chosenGrowth, setChosenGrowth] = useState<number | null>(null)
  const [chosenPe, setChosenPe] = useState<ChosenPe | null>(null)

  const endPe = resolvePe(chosenPe, known)!
  const demands = { endPe, wanted: wanted[market], span }
  const inPrice = growthInPrice(basis, price, demands)
  const growth = chosenGrowth ?? inPrice ?? limits.growth.max
  const assumptions = { ...demands, growth }
  const worth = worthOf(basis, assumptions).today
  const past = pastGrowth(years)
  const isTouched = chosenGrowth !== null || inPrice === null

  /** Before another slider moves. Otherwise the growth would adapt and the worth never change. */
  const keepGrowth = () => setChosenGrowth(growth)
  const choices = [
    ...(inPrice === null
      ? []
      : [
          {
            label: `In the price ${formatGrowth(inPrice)}`,
            isOn: chosenGrowth === null,
            onChoose: () => setChosenGrowth(null),
          },
        ]),
    ...(past
      ? [
          {
            label: `Its last ${past.span} years ${formatGrowth(past.growth)}`,
            isOn: chosenGrowth === past.growth,
            onChoose: () => setChosenGrowth(past.growth),
          },
        ]
      : []),
    { label: 'No growth', isOn: chosenGrowth === 0, onChoose: () => setChosenGrowth(0) },
  ]
  return (
    <>
      <PricedIn {...{ stock, years, basis, assumptions }} growth={inPrice} />
      <div className={cn(columns, 'border-t pt-5')}>
        <div className="grid content-start gap-5">
          <div className="flex min-h-8 items-center justify-between gap-2">
            <h3 className="font-semibold">Try your own assumptions</h3>
            {(chosenGrowth !== null || chosenPe !== null) && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setChosenGrowth(null)
                  setChosenPe(null)
                }}
              >
                Start again
              </Button>
            )}
          </div>
          <SliderField
            label="Profit growth"
            help={<HelpTip terms={explain('epsGrowth')} />}
            value={growth}
            text={formatYearly(growth)}
            {...limits.growth}
            onChange={setChosenGrowth}
            note={
              level === 'beginner'
                ? `How much more profit per share the company makes every year, for ${span} years.`
                : undefined
            }
            choices={choices}
          />
          <EndPeSlider
            value={endPe}
            chosen={chosenPe}
            known={known}
            onChange={(value) => {
              keepGrowth()
              setChosenPe(value)
            }}
          />
          <DemandControls symbol={symbol} onBeforeChange={keepGrowth} />
          {/* The outcome is below the sliders on narrow screens, so keep its result in sight.
              Dark in both themes, like a help card, so that it stands out from the panel. */}
          <p
            aria-hidden
            className="dark sticky bottom-[calc(var(--phone-menu)+0.5rem)] flex flex-wrap items-baseline justify-between gap-x-3 rounded-lg border border-foreground/20 bg-raised px-3 py-2.5 text-sm text-foreground shadow-xl lg:hidden"
          >
            <span>
              Worth{' '}
              <strong className="font-mono font-semibold">{formatRough(worth, market)}</strong>
            </span>
            <span className="text-xs text-secondary-foreground">{againstPrice(worth, price)}</span>
          </p>
        </div>
        <Outcome {...{ basis, price, market, assumptions, isTouched }} latest={years.at(-1)!} />
      </div>
    </>
  )
}
