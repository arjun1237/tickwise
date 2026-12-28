import { explain } from '@/lib/glossary'
import { defaultSetups, isSameSetup, type Horizon } from '@/lib/schemas/chart'
import { currentSetup, useChartStore } from '@/stores/chart'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { Segmented } from '@/ui-lib/common/segmented'
import { Button } from '@/ui-lib/primitives/button'

const horizons: { value: Horizon; label: string; description: string }[] = [
  { value: 'day', label: 'Day', description: 'Intraday trades' },
  { value: 'month', label: 'Month', description: 'Swing trades, weeks' },
  { value: 'year', label: 'Year', description: 'Investing, 1+ years' },
]

// About the purpose and not the settings, which the user can change
const about: Record<Horizon, string> = {
  day: 'Intraday view: moves within one session. Fundamentals are hidden.',
  month: 'Swing view: the trend of the last weeks and months, with the fundamentals below.',
  year: 'Investor view: the trend over several years, with the fundamentals below.',
}

/** For an ETF, which has no fundamentals. */
const aboutFund: Record<Horizon, string> = {
  day: 'Intraday view: moves within one session.',
  month: 'Swing view: the trend of the last weeks and months.',
  year: 'Investor view: the trend over several years. The longer you hold, the more the fee counts.',
}

/** Fits the page of a stock or an ETF to how long the user plans to hold: its chart, and which sections show. */
export function HorizonLens({ hasFundamentals = true }: { hasFundamentals?: boolean }) {
  const horizon = useChartStore((state) => state.horizon)
  const setHorizon = useChartStore((state) => state.setHorizon)
  const resetSetup = useChartStore((state) => state.resetSetup)
  const isChanged = !isSameSetup(useChartStore(currentSetup), defaultSetups[horizon])

  return (
    <section
      aria-labelledby="horizon-lens"
      className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-xl border bg-card px-4 py-3"
    >
      <div>
        <div className="flex items-center gap-1.5">
          <h2 id="horizon-lens" className="font-semibold">
            Horizon Lens
          </h2>
          <HelpTip terms={explain('horizon')} />
        </div>
        <p className="text-xs text-muted-foreground">How long do you plan to hold?</p>
      </div>
      <Segmented
        label="Horizon"
        options={horizons}
        value={horizon}
        onChange={setHorizon}
        className="max-sm:grid max-sm:w-full max-sm:grid-cols-3"
      />
      <p className="flex-1 basis-64 text-sm text-secondary-foreground">
        {(hasFundamentals ? about : aboutFund)[horizon]}
      </p>
      {isChanged && (
        <Button variant="outline" onClick={resetSetup}>
          Reset chart
        </Button>
      )}
    </section>
  )
}
