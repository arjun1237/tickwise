import { useChartStore } from '@/stores/chart'
import { Button } from '@/ui-lib/primitives/button'

/** Takes the place of the fundamentals in Day view, so that they don't seem to be missing. */
export function HiddenFundamentals() {
  const setHorizon = useChartStore((state) => state.setHorizon)
  return (
    <section
      aria-label="Fundamentals"
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed bg-card p-4"
    >
      <p className="text-sm text-secondary-foreground">
        Fundamentals and the what-if valuation are hidden in Day view: they rarely move a stock
        within one session.
      </p>
      <Button variant="outline" onClick={() => setHorizon('month')}>
        Switch to Month view
      </Button>
    </section>
  )
}
