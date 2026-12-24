import { formatRatio } from '@/lib/format/numbers'
import type { UnusualMove } from '@/lib/market/past-year'

/** How rare a move is: "Biggest rise in 4 months". Only for moves that are unusual. */
export function describeMove({ way, strength, daysSince }: UnusualMove) {
  const biggest = `Biggest ${way === 'up' ? 'rise' : 'fall'} in`
  if (daysSince === null || daysSince >= 360) return `${biggest} a year`
  if (daysSince >= 60) return `${biggest} ${Math.floor(daysSince / 30)} months`
  if (daysSince >= 14) return `${biggest} ${Math.floor(daysSince / 7)} weeks`
  return `${formatRatio(strength)} times its usual move`
}
