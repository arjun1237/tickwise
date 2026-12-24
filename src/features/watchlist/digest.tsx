import { ArrowDownIcon, ArrowUpIcon, CrosshairIcon, MinusIcon, SparklesIcon } from 'lucide-react'

import { formatGrowth } from '@/lib/format/numbers'
import { formatCandleTime } from '@/lib/format/times'
import { explain } from '@/lib/glossary'
import { changeSince, type ChangeSince } from '@/lib/market/watching'
import type { Market } from '@/lib/schemas/market-data'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { cn } from '@/ui-lib/utils'

import { digestHeight } from './layout'
import { glanceAt, useLastVisit, type WatchedRow } from './use-watched'

/** More than this is no longer a summary. */
const MOST = 4

type Change = ChangeSince & { row: WatchedRow }

/** What is worth knowing since the last visit, and a calm sentence when nothing is. */
export function Digest({ market, rows }: { market: Market; rows: WatchedRow[] }) {
  const before = useLastVisit(market, rows)
  const changes = before
    ? rows.flatMap((row): Change[] => {
        const glance = before.stocks[row.stock.symbol]
        return glance ? [{ row, ...changeSince(glance, glanceAt(row), row.candles) }] : []
      })
    : []
  const notable = changes
    .filter(({ kinds }) => kinds.length > 0)
    .sort((a, b) => b.strength - a.strength)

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
      {notable.length === 0 ? (
        <p className="text-secondary-foreground">{quietWords(before !== null, changes)}</p>
      ) : (
        <ul className="grid gap-x-6 gap-y-1 lg:grid-cols-2">
          {notable.slice(0, MOST).map((change) => (
            <Line key={change.row.stock.symbol} change={change} />
          ))}
        </ul>
      )}
      {notable.length > MOST && (
        <p className="text-xs text-muted-foreground">
          {notable.length - MOST} more had something new. These are the most unusual ones.
        </p>
      )}
    </div>
  )
}

function quietWords(hasVisit: boolean, changes: Change[]) {
  if (!hasVisit) return 'Come back later, and this shows what changed while you were away.'
  const biggest = changes.toSorted((a, b) => Math.abs(b.move) - Math.abs(a.move))[0]
  if (!biggest) return 'All stocks here are new since then.'
  if (biggest.move === 0) return 'No prices have changed. The market may have been closed.'
  return `Nothing unusual. The biggest move was ${biggest.row.stock.name} with ${formatGrowth(biggest.move)}, which is normal for it.`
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
        <strong className="font-semibold">{row.stock.name}</strong>{' '}
        <span className={cn('font-mono', move > 0 ? 'text-up' : move < 0 && 'text-down')}>
          {formatGrowth(move)}
        </span>
        : {facts.join(', ')}
      </span>
    </li>
  )
}
