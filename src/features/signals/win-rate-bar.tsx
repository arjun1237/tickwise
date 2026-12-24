import { formatRoughShare } from '@/lib/format/numbers'
import { explain } from '@/lib/glossary'
import type { Receipt } from '@/lib/signals/receipt'
import { HelpTip } from '@/ui-lib/common/help-tip'

const percent = (ratio: number) => `${ratio * 100}%`

/** The win rate with the range it is probably in, beside that of buying at any time. */
export function WinRateBar({
  winRate,
  range,
  receipt: { wins, count, anyTime },
}: {
  winRate: number
  range: { low: number; high: number }
  receipt: Receipt
}) {
  const usual = anyTime.wins / Math.max(1, anyTime.count)
  return (
    <div className="grid gap-3 rounded-lg border bg-inset p-3">
      <div>
        <p className="flex items-center gap-1 text-xs text-muted-foreground">
          Win rate
          <HelpTip terms={explain('winRate', 'likelyRange', 'anyTime')} />
        </p>
        <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
          <span className="font-mono text-xl font-semibold">{formatRoughShare(winRate)}</span>
          <span className="text-secondary-foreground">
            {wins} of {count} won, so probably between {formatRoughShare(range.low)} and{' '}
            {formatRoughShare(range.high)}
          </span>
        </p>
      </div>
      {/* The text around it says the same */}
      <div aria-hidden>
        <div className="relative h-2 rounded-full bg-border">
          <span
            className="absolute inset-y-0 rounded-full bg-primary/40"
            style={{ left: percent(range.low), width: percent(range.high - range.low) }}
          />
          <span
            className="absolute -top-1 h-4 w-0.5 -translate-x-1/2 bg-foreground"
            style={{ left: percent(usual) }}
          />
          <span
            className="absolute -top-0.5 size-3 -translate-x-1/2 rounded-full bg-primary shadow-[0_0_0_2px_var(--inset)]"
            style={{ left: percent(winRate) }}
          />
        </div>
        <p className="mt-1.5 grid grid-cols-3 font-mono text-2xs text-muted-foreground">
          <span>0%</span>
          <span className="text-center">50%</span>
          <span className="text-right">100%</span>
        </p>
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="size-2.5 rounded-full bg-primary" />
          This setup
        </li>
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="h-1.5 w-4 rounded-full bg-primary/40" />
          Likely range
        </li>
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="h-3 w-0.5 bg-foreground" />
          Buying at any time: {formatRoughShare(usual)}
        </li>
      </ul>
    </div>
  )
}
