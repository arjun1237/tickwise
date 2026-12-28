import { useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useState, type ReactNode } from 'react'

import { useInstrument } from '@/data/queries/instruments'
import { useLiveQuotes } from '@/data/queries/quotes'
import { thesisFactsQuery } from '@/data/queries/thesis'
import { deleteThesis, markSeen } from '@/data/storage/theses'
import { direction, formatGrowth, formatPrice } from '@/lib/format/numbers'
import { formatCandleTime } from '@/lib/format/times'
import { explain } from '@/lib/glossary'
import { pageOf } from '@/lib/market/instruments'
import { parseSymbol } from '@/lib/market/symbols'
import type { Market } from '@/lib/schemas/market-data'
import { isNewBreak, judge, judgeToday } from '@/lib/thesis/conditions'
import type { Change, Thesis } from '@/lib/thesis/thesis'
import { describeCondition, formatLimit } from '@/lib/thesis/words'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { Button } from '@/ui-lib/primitives/button'
import { Skeleton } from '@/ui-lib/primitives/skeleton'
import { cn } from '@/ui-lib/utils'

import { ConditionRow } from './condition-row'
import { footerHeight, headerHeight, rowHeight } from './layout'
import { conditionWords } from './wording'

interface ThesisCardProps {
  thesis: Thesis
  /** The price and other facts, below the name */
  info: ReactNode
  onEdit: () => void
  onDeleted: (thesis: Thesis, name: string) => void
}

/** A thesis with a check of each of its conditions. */
export function ThesisCard(props: ThesisCardProps) {
  const { symbol, conditions } = props.thesis
  return (
    <article
      aria-label={`Thesis on ${symbol}`}
      className="rounded-xl border bg-card text-sm [&>*+*]:border-t"
    >
      <SectionBoundary
        errorTitle={`Couldn't check your thesis on ${symbol}`}
        skeleton={<ThesisCardSkeleton conditions={conditions.length} />}
      >
        <CheckedThesis {...props} />
      </SectionBoundary>
    </article>
  )
}

export function ThesisCardSkeleton({ conditions }: { conditions: number }) {
  return (
    <>
      <div className={cn('grid px-4 py-3', headerHeight)}>
        <Skeleton />
      </div>
      {Array.from({ length: conditions }, (_, i) => (
        <div key={i} className={cn('grid px-4 py-3', rowHeight)}>
          <Skeleton />
        </div>
      ))}
      <div className={cn('grid px-4 py-3', footerHeight)}>
        <Skeleton className="w-40" />
      </div>
    </>
  )
}

function CheckedThesis({ thesis, info, onEdit, onDeleted }: ThesisCardProps) {
  const { symbol, view, reason, conditions, startedAt, price, changes } = thesis
  const { market } = parseSymbol(symbol)
  const name = useInstrument(symbol)?.name ?? symbol
  const { data: facts } = useSuspenseQuery(thesisFactsQuery(thesis))
  const quote = useLiveQuotes([symbol])[0]!
  const [hasFailed, setFailed] = useState(false)

  const checked = conditions.map((condition) => ({
    condition,
    judgement: judge(condition, facts, startedAt),
    today: judgeToday(condition, facts, startedAt, quote),
  }))
  const broken = checked.filter(({ judgement }) => judgement.status === 'broken')
  const unseen = broken.filter(({ condition, judgement }) => isNewBreak(condition, judgement))
  const since = quote.price / price - 1

  const attempt = async (action: () => Promise<unknown>) => {
    setFailed(false)
    try {
      await action()
    } catch {
      setFailed(true)
    }
  }
  return (
    <>
      <header className={cn('grid content-start gap-1 px-4 py-3', headerHeight)}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 className="text-base font-semibold">
            <Link
              {...pageOf(thesis)}
              className="rounded-sm outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
            >
              {name}
            </Link>{' '}
            <span className="font-mono text-xs font-normal text-muted-foreground">{symbol}</span>
          </h2>
          <p
            className={cn('font-semibold', broken.length > 0 ? 'text-warning' : 'text-foreground')}
          >
            {verdict(
              conditions.length,
              broken.length,
              checked.filter(({ judgement }) => /holds|near/.test(judgement.status)).length,
            )}
          </p>
        </div>
        {info}
        <p className="text-xs text-muted-foreground">
          {view === 'own' ? 'You own it' : 'You want it'} · Written{' '}
          {formatCandleTime(startedAt, '1D', market)} at{' '}
          <span className="font-mono">{formatPrice(price, market)}</span> ·{' '}
          <span className={cn('font-mono', colour[direction(Math.round(since * 1000) / 1000)])}>
            {formatGrowth(since)}
          </span>{' '}
          since then
        </p>
        {reason && (
          <blockquote className="mt-1 border-l-2 pl-3 break-words whitespace-pre-line text-secondary-foreground">
            {reason}
          </blockquote>
        )}
      </header>
      <ul className="divide-y">
        {checked.map(({ condition, judgement, today }) => (
          <ConditionRow key={condition.kind} {...{ condition, judgement, today, market }} />
        ))}
      </ul>
      {unseen.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-inset px-4 py-3">
          <p className="max-w-prose text-secondary-foreground">
            This isn&apos;t a signal to sell. Has your reason changed, or was the limit too strict?
          </p>
          <Button
            variant="outline"
            onClick={() =>
              void attempt(() =>
                markSeen(
                  symbol,
                  new Map(
                    unseen.map(({ condition, judgement }) => [condition.kind, judgement.brokeAt!]),
                  ),
                ),
              )
            }
          >
            Mark as seen
          </Button>
        </div>
      )}
      <footer className={cn('grid gap-2 px-4 py-3', footerHeight)}>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" aria-label={`Edit your thesis on ${name}`} onClick={onEdit}>
            Edit
          </Button>
          <Button
            variant="ghost"
            aria-label={`Delete your thesis on ${name}`}
            onClick={() =>
              void attempt(async () => {
                await deleteThesis(symbol)
                onDeleted(thesis, name)
              })
            }
          >
            Delete
          </Button>
          {hasFailed && (
            <p role="alert" className="text-destructive">
              Couldn&apos;t save. Try again.
            </p>
          )}
        </div>
        {changes.length > 0 && <Changes changes={changes} market={market} />}
      </footer>
    </>
  )
}

const colour = { up: 'text-up', down: 'text-down', flat: 'text-muted-foreground' }

function verdict(total: number, broken: number, holding: number) {
  if (broken > 0) return `${broken} of ${total} no longer ${broken === 1 ? 'holds' : 'hold'}`
  if (holding === total) {
    if (total <= 2) return total === 1 ? 'The condition holds' : 'Both conditions hold'
    return `All ${total} conditions hold`
  }
  return `${holding} of ${total} ${holding === 1 ? 'holds' : 'hold'}`
}

/** What the user changed since writing it, newest first. */
function Changes({ changes, market }: { changes: Change[]; market: Market }) {
  return (
    <details className="text-xs text-secondary-foreground">
      <summary className="w-fit cursor-pointer rounded-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
        {changes.length === 1 ? '1 change' : `${changes.length} changes`} since you wrote it
      </summary>
      <div className="mt-2 flex items-start gap-1.5">
        <ul className="grid gap-1">
          {changes.toReversed().map((change, i) => (
            <li key={i} className="break-words">
              <span className="text-muted-foreground">
                {formatCandleTime(change.at, '1D', market)}:
              </span>{' '}
              {describeChange(change, market)}
            </li>
          ))}
        </ul>
        <HelpTip terms={explain('goalposts')} />
      </div>
    </details>
  )
}

function describeChange(change: Change, market: Market) {
  if (change.kind === 'reason') return `Reason changed. It was “${change.before}”`
  const { kind, from, to, wasBroken } = change
  const state = wasBroken ? ' It was broken at that time.' : ''
  if (from === null) return `Added “${describeCondition(kind, to!, market)}”.`
  if (to === null) return `Removed “${describeCondition(kind, from, market)}”.${state}`
  return `${conditionWords[kind].name} changed from ${formatLimit(kind, from, market)} to ${formatLimit(kind, to, market)}.${state}`
}
