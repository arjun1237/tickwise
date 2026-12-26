import { Link } from '@tanstack/react-router'

import { formatGrowth, formatRoughShare, formatScore } from '@/lib/format/numbers'
import { formatCandleTime } from '@/lib/format/times'
import type { Clues, Outcome } from '@/lib/practice/round'
import { isRight, pointsOf, type Call } from '@/lib/practice/score'
import type { Stock } from '@/lib/schemas/market-data'
import { usePreferences } from '@/stores/preferences'
import { Change } from '@/ui-lib/common/change'
import { Button } from '@/ui-lib/primitives/button'

import { directionWords, spanWords } from './words'

/** How often this many out of 100 calls should be wrong, in words. */
const lessons = {
  0.5: 'You called it a guess, so being right or wrong says nothing.',
  0.6: 'At 60% sure, 2 of 5 calls should be wrong.',
  0.75: 'At 75% sure, 1 of 4 calls should be wrong.',
  0.9: 'At 90% sure, 1 of 10 calls should be wrong.',
}

/** How the call turned out. */
export function Result({
  stock,
  call,
  clues,
  outcome,
  isScored,
  hasFailed,
  isLoading,
  onNext,
}: {
  stock: Stock
  call: Call
  clues: Clues
  outcome: Outcome
  isScored: boolean
  /** The call couldn't be saved */
  hasFailed: boolean
  /** While the next chart loads */
  isLoading: boolean
  onNext: () => void
}) {
  const level = usePreferences((state) => state.level)
  const right = isRight(call)
  return (
    <div className="flex grow flex-col gap-4 text-sm">
      <div role="status" className="grid gap-1">
        <p className="text-xl font-semibold">
          {right ? 'You were right' : 'You were wrong'}
          {isScored && <span className="font-mono"> {formatScore(pointsOf(call))} points</span>}
        </p>
        <p className="text-secondary-foreground">
          You said {directionWords[call.direction]}, {formatRoughShare(call.sureness)} sure. The
          price changed by <Change ratio={outcome.change} className="font-semibold" />{' '}
          {spanWords[call.span].later}.
        </p>
      </div>
      <p>
        It was{' '}
        <Link
          to="/stocks/$symbol"
          params={{ symbol: stock.symbol }}
          className="rounded-sm font-semibold text-primary underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {stock.name}
        </Link>{' '}
        on {formatCandleTime(call.time, '1D', stock.market)}.
      </p>
      <dl className="grid gap-1.5 rounded-lg border bg-inset px-3 py-2.5">
        {[
          ['Lowest on the way', formatGrowth(outcome.lowest)],
          ['Highest on the way', formatGrowth(outcome.highest)],
          ['How often it rose before', formatRoughShare(clues.usuallyHigher)],
        ].map(([name, value]) => (
          <div key={name} className="flex justify-between gap-2">
            <dt className="text-muted-foreground">{name}</dt>
            <dd className="font-mono">{value}</dd>
          </div>
        ))}
      </dl>
      {level === 'beginner' && (
        <p className="text-secondary-foreground">
          <strong className="font-semibold text-primary">One result says little.</strong>{' '}
          {lessons[call.sureness]} {isScored && 'Your score below shows more with every call.'}
        </p>
      )}
      {hasFailed && (
        <p role="alert" className="text-destructive">
          Couldn&apos;t save this call, so it doesn&apos;t count towards your score.
        </p>
      )}
      <Button size="lg" className="mt-auto" loading={isLoading} onClick={onNext}>
        {isScored ? 'Next chart' : 'Another date'}
      </Button>
    </div>
  )
}
