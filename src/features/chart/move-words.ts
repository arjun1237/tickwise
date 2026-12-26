import { direction, formatPercent, formatRatio } from '@/lib/format/numbers'
import { marketSide, type DayMove } from '@/lib/market/day-events'

const size = (ratio: number) => formatPercent(Math.abs(ratio)).replace('+', '')

/** A move, and whether it is much for this stock. */
export function summariseMove({ change, usual, isUnusual }: DayMove) {
  const way = direction(change)
  const move = way === 'flat' ? 'Unchanged' : `${way === 'up' ? 'Up' : 'Down'} ${size(change)}`
  if (!usual) return `${move}. There is too little history to say if that is much.`
  if (isUnusual) return `${move}, ${formatRatio(Math.abs(change) / usual)} times its usual move.`
  return `${move}, which is within what is normal for this stock. A move like this needs no reason.`
}

/** What the main index did on the day of an unusual move. It describes the day and names no cause. */
export function besideMarket({ change }: DayMove, name: string, index: number) {
  const way = index > 0 ? 'rose' : 'fell'
  return {
    with: `The ${name} ${way} too, so much of the market moved the same way that day.`,
    against: `The ${name} ${way}, so the stock moved against the market that day.`,
    little: `The ${name} moved much less, so this was mostly the stock and not the whole market.`,
  }[marketSide(change, index)]
}
