import { useSuspenseQuery } from '@tanstack/react-query'

import { marketRecordQuery } from '@/data/queries/record'
import { formatPercent, formatRoughShare } from '@/lib/format/numbers'
import { explain } from '@/lib/glossary'
import type { Horizon } from '@/lib/schemas/chart'
import type { Market } from '@/lib/schemas/market-data'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { Skeleton } from '@/ui-lib/primitives/skeleton'

import { receiptTiles } from './layout'
import { Tile } from './tile'

const places: Record<Market, string> = { IN: 'Indian', US: 'US' }
const height = 'min-h-[11rem] sm:min-h-[8.5rem]'

/** How the setup did on every stock of a market, for when one stock has too few trades. */
export function MarketRecord({ market, horizon }: { market: Market; horizon: Horizon }) {
  return (
    <section aria-label="All stocks together" className="grid gap-2">
      <div className="flex items-center gap-1.5">
        <h3 className="font-semibold text-secondary-foreground">
          The same setup on all {places[market]} stocks in Tickwise
        </h3>
        <HelpTip terms={explain('winRate', 'averageResult', 'anyTime')} />
      </div>
      <SectionBoundary
        errorTitle="Couldn't test the other stocks"
        skeleton={
          <div role="status" className={`grid content-start gap-2 ${height}`}>
            <Skeleton className="h-[4.75rem]" />
            <p className="text-xs text-muted-foreground">
              Testing every stock. This takes a few seconds.
            </p>
          </div>
        }
        resetKey={`${market} ${horizon}`}
      >
        <Summary market={market} horizon={horizon} />
      </SectionBoundary>
    </section>
  )
}

function Summary({ market, horizon }: { market: Market; horizon: Horizon }) {
  const { data } = useSuspenseQuery(marketRecordQuery(market, horizon))
  const { tested, receipt } = data
  if (!receipt) {
    return <p className={height}>None of the {tested} stocks has a finished trade.</p>
  }
  const { count, stocks, winRate, average, worst, anyTime } = receipt
  return (
    <div className={`grid content-start gap-2 ${height}`}>
      <dl className={receiptTiles}>
        <Tile label="Trades" value={String(count)} note={`on ${stocks} of ${tested} stocks`} />
        <Tile
          label="Win rate"
          value={formatRoughShare(winRate)}
          note={`Any time ${formatRoughShare(anyTime.winRate)}`}
        />
        <Tile
          label="Average"
          value={formatPercent(average)}
          note={`Any time ${formatPercent(anyTime.average)}`}
        />
        <Tile label="Worst trade" value={formatPercent(worst)} note="after costs" />
      </dl>
      <p className="text-xs text-muted-foreground">
        This is about the setup, not about this stock. Stocks rise and fall together, so {count}{' '}
        trades here say less than {count} separate ones.
      </p>
    </div>
  )
}
