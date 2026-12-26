import {
  CircleCheckIcon,
  CircleDashedIcon,
  CircleGaugeIcon,
  CircleHelpIcon,
  TriangleAlertIcon,
  type LucideIcon,
} from 'lucide-react'

import { explain } from '@/lib/glossary'
import type { Market } from '@/lib/schemas/market-data'
import type { Condition, Judgement } from '@/lib/thesis/conditions'
import { describeCheck, describeCondition, describeValue } from '@/lib/thesis/words'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { cn } from '@/ui-lib/utils'

import { rowHeight } from './layout'
import { conditionWords } from './wording'

const looks: Record<Judgement['status'], { Icon: LucideIcon; text: string; className: string }> = {
  holds: { Icon: CircleCheckIcon, text: 'Holds', className: 'text-up' },
  near: { Icon: CircleGaugeIcon, text: 'Holds, but close to your limit', className: 'text-up' },
  broken: { Icon: TriangleAlertIcon, text: 'No longer holds', className: 'text-warning' },
  waiting: { Icon: CircleDashedIcon, text: 'Not true yet', className: 'text-muted-foreground' },
  unknown: {
    Icon: CircleHelpIcon,
    text: "Can't be checked now",
    className: 'text-muted-foreground',
  },
}

/** One condition of a thesis, whether it holds, and since when it doesn't. */
export function ConditionRow({
  condition: { kind, limit },
  judgement: { status, value, first, brokeAt, recovered },
  today,
  market,
}: {
  condition: Condition
  judgement: Judgement
  /** What the live price would change at the close */
  today: 'breaks' | 'returns' | null
  market: Market
}) {
  const { Icon, text, className } = looks[status]
  const now = describeValue(kind, value, market)
  const before = describeValue(kind, first, market)
  return (
    <li className={cn('flex gap-3 px-4 py-3', rowHeight)}>
      <Icon aria-hidden className={cn('mt-0.5 size-4 shrink-0', className)} />
      <div className="grid flex-1 content-start gap-x-4 gap-y-0.5 sm:grid-cols-[1fr_auto]">
        <div className="flex items-center gap-1.5">
          <h3 className="font-medium">{describeCondition(kind, limit, market)}</h3>
          <HelpTip terms={explain(...conditionWords[kind].terms)} />
        </div>
        <p className="font-mono font-semibold sm:text-right">
          <span className="sr-only">Last check: </span>
          {now}
        </p>
        <p className="text-xs text-secondary-foreground">
          <strong className={cn('font-semibold', className)}>{text}</strong>
          {brokeAt !== null && ` since ${describeCheck(kind, brokeAt, market)}`}.
          {recovered &&
            ` It also broke at ${describeCheck(kind, recovered.from, market)} and held again from ${describeCheck(kind, recovered.to, market)}.`}
          {today === 'breaks' && ' At the price right now, it would break at the close.'}
          {today === 'returns' && ' At the price right now, it would hold again at the close.'}
        </p>
        {before !== now && (
          <p className="text-xs text-muted-foreground sm:text-right">
            When added: <span className="font-mono">{before}</span>
          </p>
        )}
      </div>
    </li>
  )
}
