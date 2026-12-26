import { formatGrowth, formatPrice, formatRatio, formatRoundMoney } from '@/lib/format/numbers'
import type { Market } from '@/lib/schemas/market-data'
import type { PeSource } from '@/lib/valuation/what-if'

/**
 * An amount that is only as good as its assumptions, so without decimals where possible. Amounts
 * that are added up give the size of their total, so that all of them are rounded alike.
 */
export const formatRough = (amount: number, market: Market, size = amount) =>
  Math.abs(size) >= 100 ? formatRoundMoney(amount, market) : formatPrice(amount, market)

export const formatYearly = (rate: number) => `${formatGrowth(rate)} a year`

/** Growth that shows as 0.0% counts as none. */
const isFlat = (growth: number) => Math.abs(growth) < 0.0005

/** What the profit does, such as "profit growing by 10.5% a year". */
export function profitMove(growth: number) {
  if (isFlat(growth)) return 'the profit staying the same'
  const size = formatGrowth(Math.abs(growth)).replace('+', '')
  return growth > 0 ? `profit growing by ${size} a year` : `profit shrinking by ${size} a year`
}

/** How a worth compares with the price now. Close to it counts as the same. */
export function againstPrice(worth: number, price: number) {
  const difference = worth / price - 1
  if (Math.abs(difference) < 0.005) return 'about the price now'
  const size = formatGrowth(Math.abs(difference)).replace('+', '')
  return `${size} ${difference > 0 ? 'above' : 'below'} the price now`
}

const peNames: Record<PeSource, string> = {
  sector: 'Sector',
  past: 'Its 5-yr avg',
  now: 'Now',
}
export const peChoice = (source: PeSource, value: number) =>
  `${peNames[source]} ${formatRatio(value)}`
