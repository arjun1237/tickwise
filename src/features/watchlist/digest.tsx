import { ArrowDownIcon, ArrowUpIcon, CrosshairIcon, MinusIcon, SparklesIcon } from 'lucide-react'

import { formatGrowth } from '@/lib/format/numbers'
import { formatCandleTime } from '@/lib/format/times'
import { explain } from '@/lib/glossary'
import { coveredTypes, typeWords } from '@/lib/market/instruments'
import { changeSince, type ChangeSince } from '@/lib/market/watching'
import type { Market } from '@/lib/schemas/market-data'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { cn } from '@/ui-lib/utils'

import { digestHeight } from './layout'
import { glanceAt, useLastVisit, type WatchedRow } from './use-watched'

/** More than this of one type is no longer a summary. */
const MOST = 4

type Change = ChangeSince & { row: WatchedRow }

/** What is worth knowing since the last visit, and a calm sentence when nothing is. */
export function Digest({ market, rows }: { market: Market; rows: WatchedRow[] }) {
  const before = useLastVisit(market, rows)
  const changes = before
    ? rows.flatMap((row): Change[] => {
        const glance = before.stocks[row.instrument.symbol]
        return glance ? [{ row, ...changeSince(glance, glanceAt(row), row.candles) }] : []
      })
    : []
  // The most unusual ones first, but types never mix in a ranking
  const notable = coveredTypes.map((type) =>
    changes
      .filter(({ row, kinds }) => row.instrument.type === type && kinds.length > 0)
      .sort((a, b) => b.strength - a.strength),
  )
  const shown = notable.flatMap((ofType) => ofType.slice(0, MOST))
  const hidden = notable.flat().length - shown.length

  return (
    <div
      role="group"
      aria-label="Since you last looked"
      className={cn('grid content-start gap-1.5 border-b bg-inset px-4 py-3 text-sm', digestHeight)}
    >
      <div className="flex flex-wrap items-center gap-x-1.5">
        <SparklesIcon aria-hidden className="size-4 text-primary" />
        <h3 className="font-semibold">Since you last looked</h3>
        <HelpTip terms={explain('sinceLastLook', 'sinceAdded', 'buyZone')} />
        {before && (
          <span className="text-xs text-muted-foreground">
            {formatCandleTime(before.at, '5m', market)}
          </span>
        )}
      </div>
      {shown.length === 0 ? (
        <p className="text-secondary-foreground">{quietWords(before !== null, changes)}</p>
      ) : (
        <ul className="grid gap-x-6 gap-y-1 lg:grid-cols-2">
          {shown.map((change) => (
            <Line key={change.row.instrument.symbol} change={change} />
          ))}
        </ul>
      )}
      {hidden > 0 && (
        <p className="text-xs text-muted-foreground">
          {hidden} more had something new. These are the most unusual ones
          {shown.length > MOST && ' of each type'}.
        </p>
      )}
    </div>
  )
}

function quietWords(hasVisit: boolean, changes: Change[]) {
  if (!hasVisit) return 'Come back later, and this shows what changed while you were away.'
  if (changes.length === 0) return 'Everything here is new since then.'
  if (changes.every(({ move }) => move === 0)) {
    return 'No prices have changed. The market may have been closed.'
  }
  // Of one type, as an index moves less than most stocks
  const types = coveredTypes.filter((type) =>
    changes.some(({ row }) => row.instrument.type === type),
  )
  const type = types[0]!
  const biggest = changes
    .filter(({ row }) => row.instrument.type === type)
    .sort((a, b) => Math.abs(b.move) - Math.abs(a.move))[0]!
  const whose =
    types.length > 1 ? ` of the ${typeWords[type].many.replace('Stocks', 'stocks')}` : ''
  return `Nothing unusual. The biggest move${whose} was ${biggest.row.instrument.name} with ${formatGrowth(biggest.move)}, which is normal for it.`
}

function Line({ change: { row, move, days, kinds } }: { change: Change }) {
  const Icon = kinds.includes('unusual')
    ? move > 0
      ? ArrowUpIcon
      : ArrowDownIcon
    : kinds.includes('zone')
      ? CrosshairIcon
      : kinds.includes('high')
        ? ArrowUpIcon
        : kinds.includes('low')
          ? ArrowDownIcon
          : MinusIcon
  const time = days > 1 ? `${days} trading days` : 'a day'
  const facts = [
    kinds.includes('unusual') && `far more than usual for ${time}`,
    kinds.includes('high') && 'new 52-week high',
    kinds.includes('low') && 'new 52-week low',
    kinds.includes('zone') && 'now in its buy zone for Month',
  ].filter(Boolean)
  return (
    <li className="flex gap-2">
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      <span>
        <strong className="font-semibold">{row.instrument.name}</strong>{' '}
        <span className={cn('font-mono', move > 0 ? 'text-up' : move < 0 && 'text-down')}>
          {formatGrowth(move)}
        </span>
        : {facts.join(', ')}
      </span>
    </li>
  )
}
