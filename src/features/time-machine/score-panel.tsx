import { Link } from '@tanstack/react-router'
import { useMemo, useState } from 'react'

import { deleteCalls, useCalls, type SavedCall } from '@/data/storage/calls'
import { formatRoughShare, formatScore } from '@/lib/format/numbers'
import { formatCandleTime } from '@/lib/format/times'
import { explain } from '@/lib/glossary'
import { parseSymbol } from '@/lib/market/symbols'
import { isRight, MIN_CALLS, pointsOf, scoreCalls, type Score } from '@/lib/practice/score'
import { Change } from '@/ui-lib/common/change'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { Panel } from '@/ui-lib/common/panel'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { Button } from '@/ui-lib/primitives/button'
import { Skeleton } from '@/ui-lib/primitives/skeleton'

import { directionWords, spanWords, sureWords } from './words'

const LISTED = 10

/** How all calls on mystery stocks turned out, and whether the user is as good as they think. */
export function ScorePanel() {
  return (
    <Panel
      title="Your score"
      note="Mystery stocks of both markets"
      help={<HelpTip terms={explain('practicePoints', 'calibration')} />}
    >
      <SectionBoundary errorTitle="Couldn't open your score" skeleton={<ScoreSkeleton />}>
        <SavedScore />
      </SectionBoundary>
    </Panel>
  )
}

const ScoreSkeleton = () => (
  <div className="p-4">
    <Skeleton className="h-10" />
  </div>
)

function SavedScore() {
  // Not a suspense query: this one reads the browser's own storage
  const calls = useCalls()
  const score = useMemo(() => calls && scoreCalls(calls), [calls])
  if (!calls || !score) return <ScoreSkeleton />
  if (calls.length === 0) {
    return (
      <p className="p-4 text-sm text-secondary-foreground">
        Make your first call above. Your score and how well you know your own limits appear here.
      </p>
    )
  }
  return (
    <div className="grid grid-cols-1 gap-5 p-4 text-sm">
      <Figures score={score} />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <SureOrTooSure score={score} />
        <LatestCalls calls={calls} />
      </div>
      <StartOver count={calls.length} />
    </div>
  )
}

function Figures({ score: { count, points, right, alwaysHigher } }: { score: Score }) {
  const figures = [
    { name: 'Points', value: formatScore(points), text: 'A pure guesser stays at 0' },
    {
      name: 'You were right',
      value: `${right} of ${count}`,
      text: formatRoughShare(right / count),
    },
    {
      name: 'Always saying “higher”',
      value: `${alwaysHigher} of ${count}`,
      text: 'would have been right on the same charts',
    },
  ]
  return (
    <dl className="grid gap-2 sm:grid-cols-3">
      {figures.map(({ name, value, text }) => (
        <div key={name} className="rounded-lg border bg-inset px-3 py-2.5">
          <dt className="text-xs text-muted-foreground">{name}</dt>
          <dd>
            <span className="font-mono text-lg font-semibold">{value}</span>
            <span className="block text-xs text-secondary-foreground">{text}</span>
          </dd>
        </div>
      ))}
    </dl>
  )
}

const verdicts = {
  'too-sure': 'You are too sure. Your calls come true less often than you say.',
  fair: 'You know your limits. Your calls come true about as often as you say.',
  'too-careful': 'You are too careful. Your calls come true more often than you say.',
}

function SureOrTooSure({ score: { levels, judged, verdict } }: { score: Score }) {
  const missing = MIN_CALLS - judged
  return (
    <section className="grid content-start gap-3">
      <div className="flex items-center gap-1.5">
        <h3 className="font-semibold">Sure, or too sure?</h3>
        <HelpTip terms={explain('calibration')} />
      </div>
      <p className="text-secondary-foreground">
        {verdict === 'too-few'
          ? `${missing} more ${missing === 1 ? 'call' : 'calls'} that ${missing === 1 ? "isn't a guess" : "aren't guesses"} until this can say something. Before that, luck decides too much.`
          : verdicts[verdict]}
      </p>
      <ul className="grid gap-2.5">
        {levels.map(({ sureness, count, right }) => (
          <li key={sureness} className="grid gap-1">
            <p className="flex justify-between gap-2">
              <span>
                You said {formatRoughShare(sureness)}{' '}
                <span className="text-muted-foreground">({sureWords[sureness].toLowerCase()})</span>
              </span>
              <span className="text-secondary-foreground">
                {count === 0
                  ? 'No calls yet'
                  : `Right ${right} of ${count}, ${formatRoughShare(right / count)}`}
              </span>
            </p>
            <div aria-hidden className="relative h-2 rounded-full bg-muted">
              {count > 0 && (
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${(right / count) * 100}%` }}
                />
              )}
              {/* What was claimed */}
              <div
                className="absolute -inset-y-1 w-0.5 bg-foreground"
                style={{ left: `${sureness * 100}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted-foreground">
        The bar is how often you were right, the line what you said.
      </p>
    </section>
  )
}

function LatestCalls({ calls }: { calls: SavedCall[] }) {
  return (
    <section className="grid grid-cols-1 content-start gap-2">
      <h3 className="font-semibold">Latest calls</h3>
      <div className="relative overflow-x-auto">
        <table className="w-full whitespace-nowrap">
          <thead className="text-xs text-muted-foreground">
            <tr className="border-b [&>th]:py-1.5 [&>th]:pr-3 [&>th]:text-left [&>th]:font-medium">
              <th>Stock</th>
              <th>Your call</th>
              <th>What happened</th>
              <th>Points</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {calls.slice(0, LISTED).map((call) => {
              const { market, ticker } = parseSymbol(call.symbol)
              return (
                <tr key={call.id} className="[&>*]:py-1.5 [&>*]:pr-3">
                  <th scope="row" className="text-left font-normal">
                    <Link
                      to="/stocks/$symbol"
                      params={{ symbol: call.symbol }}
                      className="rounded-sm font-semibold outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {ticker}
                    </Link>
                    <span className="block text-xs text-muted-foreground">
                      {formatCandleTime(call.time, '1D', market)}
                    </span>
                  </th>
                  <td>
                    {directionWords[call.direction]}
                    <span className="block text-xs text-muted-foreground">
                      {formatRoughShare(call.sureness)} sure, {spanWords[call.span].label}
                    </span>
                  </td>
                  <td>
                    <Change ratio={call.change} />
                    <span className="block text-xs text-muted-foreground">
                      {isRight(call) ? 'Right' : 'Wrong'}
                    </span>
                  </td>
                  <td className="font-mono">{formatScore(pointsOf(call))}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}

/** Deletes everything, after asking. */
function StartOver({ count }: { count: number }) {
  const [step, setStep] = useState<'idle' | 'asking' | 'failed'>('idle')
  if (step === 'idle') {
    return (
      <Button variant="outline" className="justify-self-start" onClick={() => setStep('asking')}>
        Start over
      </Button>
    )
  }
  return (
    <div role="status" className="flex flex-wrap items-center gap-2">
      <p>
        {step === 'failed'
          ? "Couldn't delete them. Try again?"
          : `Delete ${count === 1 ? 'your call' : `all ${count} calls`}? There is no way back.`}
      </p>
      <Button
        variant="destructive"
        onClick={() =>
          void deleteCalls().then(
            () => setStep('idle'),
            () => setStep('failed'),
          )
        }
      >
        Delete
      </Button>
      <Button variant="ghost" onClick={() => setStep('idle')}>
        Keep
      </Button>
    </div>
  )
}
