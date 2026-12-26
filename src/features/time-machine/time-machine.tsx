import { useState, useTransition, type ReactNode } from 'react'

import { explain } from '@/lib/glossary'
import { spanSchema, type Span } from '@/lib/practice/round'
import type { IndicatorId } from '@/lib/schemas/chart'
import type { Market } from '@/lib/schemas/market-data'
import { usePracticeStore } from '@/stores/practice'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { Panel } from '@/ui-lib/common/panel'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { Segmented } from '@/ui-lib/common/segmented'
import { cn } from '@/ui-lib/utils'

import { Round, RoundSkeleton, type RoundSetup } from './round'
import { spanWords } from './words'

const spans = spanSchema.options.map((value) => ({ value, label: spanWords[value].label }))
const modes = [
  { value: 'mystery', label: 'Mystery stock' },
  { value: 'own', label: 'Choose my own' },
] as const

const drawRound = (id: number, span: Span, isMystery: boolean): RoundSetup => ({
  id,
  span,
  isMystery,
  stockDraw: Math.random(),
  momentDraw: Math.random(),
})

/** Practice on past charts. Give it the market as its key, as a round belongs to one. */
export function TimeMachine({
  market,
  search,
  indicatorMenu,
}: {
  market: Market
  /** A search box that calls `onSelect` with a symbol */
  search: (onSelect: (symbol: string) => void) => ReactNode
  indicatorMenu: (chosen: IndicatorId[], onChange: (chosen: IndicatorId[]) => void) => ReactNode
}) {
  const indicators = usePracticeStore((state) => state.indicators)
  const setIndicators = usePracticeStore((state) => state.setIndicators)
  const [setup, setSetup] = useState(() => drawRound(0, 'month', true))
  // The settings change at once, and the chart once its prices are there
  const [chosen, setChosen] = useState({ span: setup.span, isMystery: setup.isMystery })
  const [isLoading, startTransition] = useTransition()

  const start = (changes: Partial<RoundSetup> = {}) => {
    const next = { ...drawRound(setup.id + 1, chosen.span, chosen.isMystery), ...changes }
    setChosen({ span: next.span, isMystery: next.isMystery })
    startTransition(() => setSetup(next))
  }

  return (
    <Panel
      title="Practice round"
      note="Past prices only. Nothing is bought or sold."
      help={<HelpTip terms={explain('practicePoints')} />}
    >
      <div className="grid grid-cols-1 gap-4 p-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Segmented
            label="Stock"
            tone="neutral"
            options={modes}
            value={chosen.isMystery ? 'mystery' : 'own'}
            onChange={(mode) => start({ isMystery: mode === 'mystery' })}
          />
          <Segmented
            label="How far ahead"
            tone="neutral"
            options={spans}
            value={chosen.span}
            onChange={(span) =>
              start(chosen.isMystery ? { span } : { span, symbol: setup.symbol, date: setup.date })
            }
          />
        </div>
        <SectionBoundary
          errorTitle="Couldn't load the past prices"
          skeleton={<RoundSkeleton />}
          resetKey={String(setup.id)}
        >
          <div
            aria-busy={isLoading}
            className={cn('transition-opacity', isLoading && 'opacity-50')}
          >
            <Round
              key={setup.id}
              market={market}
              setup={setup}
              isLoading={isLoading}
              search={search((symbol) => start({ symbol }))}
              indicatorMenu={indicatorMenu(indicators, setIndicators)}
              onDateChange={(symbol, date) => start({ symbol, date })}
              onNext={() => start({ symbol: chosen.isMystery ? undefined : setup.symbol })}
            />
          </div>
        </SectionBoundary>
      </div>
    </Panel>
  )
}
