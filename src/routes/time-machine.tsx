import { createFileRoute } from '@tanstack/react-router'

import { pageTitle } from '@/app/page-title'
import { IndicatorMenu } from '@/features/chart'
import { InstrumentSearch } from '@/features/search'
import { ScorePanel, TimeMachine } from '@/features/time-machine'
import { usePreferences } from '@/stores/preferences'

export const Route = createFileRoute('/time-machine')({
  head: pageTitle('Time Machine'),
  component: TimeMachinePage,
})

function TimeMachinePage() {
  const market = usePreferences((state) => state.market)
  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="grid gap-1">
        <h1 className="text-2xl font-bold tracking-tight">Time Machine</h1>
        <p className="text-sm text-secondary-foreground">
          Go back to a day in the past, make a call without seeing the future, and learn how sure
          you can really be. Simulated prices move at random, so here nobody can stay ahead for
          long.
        </p>
      </div>
      <TimeMachine
        key={market}
        market={market}
        search={(onSelect) => (
          <InstrumentSearch
            label="Choose a stock"
            className="w-full sm:w-80"
            market={market}
            onlyMarket={market}
            onSelect={onSelect}
          />
        )}
        indicatorMenu={(chosen, onChange) => (
          <IndicatorMenu chosen={chosen} timeframe="1D" onChange={onChange} />
        )}
      />
      <ScorePanel />
    </div>
  )
}
