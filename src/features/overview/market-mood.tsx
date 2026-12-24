import { useMarketQuotes } from '@/data/queries/market-quotes'
import { formatPercent } from '@/lib/format/numbers'
import { explain } from '@/lib/glossary'
import { marketMood } from '@/lib/market/overview'
import type { Market } from '@/lib/schemas/market-data'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { Skeleton } from '@/ui-lib/primitives/skeleton'

/** How strong the market is today, on a scale from 0 to 100. */
export function MarketMood({ market }: { market: Market }) {
  return (
    <section aria-label="Market mood">
      <SectionBoundary
        errorTitle="Couldn't load the market mood"
        skeleton={<Skeleton className="h-33 rounded-xl" />}
        resetKey={market}
      >
        <MoodMeter market={market} />
      </SectionBoundary>
    </section>
  )
}

function MoodMeter({ market }: { market: Market }) {
  const quotes = useMarketQuotes(market).map(({ quote }) => quote)
  const { score, label, rising, total, averageChange } = marketMood(quotes)
  return (
    <div className="grid h-full content-between gap-2 rounded-xl border bg-card p-4">
      <div className="flex items-center gap-1.5">
        <h2 className="text-sm text-muted-foreground">Market mood today</h2>
        <HelpTip terms={explain('mood')} />
      </div>
      <p className="flex items-baseline justify-between text-xl font-semibold lg:text-2xl">
        {label}
        <span className="text-sm font-normal text-muted-foreground">{score} / 100</span>
      </p>
      <div className="grid gap-2">
        <div
          role="meter"
          aria-label="Market mood"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={score}
          aria-valuetext={`${label}, ${score} out of 100`}
          className="relative h-1.5 rounded-full bg-linear-to-r from-down via-muted to-up"
        >
          <span
            className="absolute -inset-y-1 w-1 -translate-x-1/2 rounded-full bg-foreground ring-2 ring-card"
            style={{ left: `${score}%` }}
          />
        </div>
        <p className="text-xs text-muted-foreground">
          {rising} of {total} stocks up, average {formatPercent(averageChange)}
        </p>
      </div>
    </div>
  )
}
