import { useRunUp } from '@/data/queries/reality'
import { formatRoughShare } from '@/lib/format/numbers'
import type { Horizon } from '@/lib/schemas/chart'
import { MIN_CASES, type RunUp } from '@/lib/signals/run-up'
import { Change } from '@/ui-lib/common/change'
import { Skeleton } from '@/ui-lib/primitives/skeleton'
import { cn } from '@/ui-lib/utils'

import { HorizonPanel } from './horizon-panel'
import { fomoHeight, type Noun } from './layout'

/** In step with `runUpRules` in `lib/signals/run-up.ts`. */
const spans: Record<Horizon, { back: string; ahead: string }> = {
  day: { back: 'hour of trading', ahead: 'one hour of trading' },
  month: { back: '5 trading days', ahead: '15 trading days' },
  year: { back: '13 weeks', ahead: '52 weeks' },
}

/** Whether the price has just run up or dropped so fast that it tempts people to hurry. */
export function FomoCheck({ symbol, noun = 'stock' }: { symbol: string; noun?: Noun }) {
  return (
    <HorizonPanel
      title="FOMO check"
      term="fomo"
      errorTitle="Couldn't load the FOMO check"
      skeleton={<FomoSkeleton />}
      symbol={symbol}
    >
      {(shownSymbol, horizon) => <Result symbol={shownSymbol} horizon={horizon} noun={noun} />}
    </HorizonPanel>
  )
}

function FomoSkeleton() {
  return (
    <div className={cn('grid content-start gap-4 p-4 max-sm:min-h-[13.8rem]', fomoHeight)}>
      <Skeleton className="h-20" />
      <Skeleton className="h-12" />
    </div>
  )
}

const verdicts: Record<RunUp['kind'], string> = {
  jump: 'It has just jumped',
  ordinary: 'No rush in the price',
  drop: 'It has just dropped',
}

function Result({ symbol, horizon, noun }: { symbol: string; horizon: Horizon; noun: Noun }) {
  const runUp = useRunUp(symbol, horizon)
  const { back, ahead } = spans[horizon]
  if (!runUp) {
    return (
      <p className={cn('p-4 text-sm text-secondary-foreground', fomoHeight)}>
        There are too few past prices to say which moves are usual for this {noun}.
      </p>
    )
  }
  return (
    <div className={cn('flex grow flex-col gap-4 p-4 text-sm', fomoHeight)}>
      <div className="grid gap-1.5">
        <p className="text-xl font-semibold">{verdicts[runUp.kind]}</p>
        <p className="text-secondary-foreground">
          <Change ratio={runUp.move} className="font-semibold" /> in the last {back}. Higher than{' '}
          {formatRoughShare(runUp.rank)} of its past moves.
        </p>
      </div>
      <p className="rounded-lg border bg-inset px-3 py-2.5 text-secondary-foreground">
        {whatCameNext(runUp, ahead)}
      </p>
      <p className="mt-auto text-xs text-muted-foreground">
        What happened before says little about this time. Not advice to buy or to wait.
      </p>
    </div>
  )
}

function whatCameNext({ kind, after, usuallyHigher }: RunUp, ahead: string) {
  const usual = `${formatRoughShare(usuallyHigher)} of the time`
  if (!after) return `At any moment, the price was higher ${ahead} later ${usual}.`
  const { count, higher } = after
  const name = `${kind}${count === 1 ? '' : 's'}`
  if (count < MIN_CASES) {
    return `There were only ${count} earlier ${name} like this with a known outcome, too few to say what usually follows. After any moment, the price was higher ${ahead} later ${usual}.`
  }
  return `After ${count} earlier ${name} like this, the price was higher ${ahead} later in ${higher} (${formatRoughShare(higher / count)}). After any moment, that was ${usual}.`
}
