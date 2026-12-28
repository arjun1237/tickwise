import { formatShare, formatValue } from '@/lib/format/numbers'
import { formatStoryTime } from '@/lib/format/times'
import { parseSymbol } from '@/lib/market/symbols'

import type { Alert, Hit } from './alerts'

/** What an alert waits for: `Falls to ₹3,800.00`. */
export function describeAlert(alert: Alert) {
  if (alert.kind === 'move') return `Moves ${formatShare(alert.limit)} or more in a day`
  const { market } = parseSymbol(alert.symbol)
  return `${alert.way === 'up' ? 'Rises' : 'Falls'} to ${formatValue(alert.level, market, alert.type)}`
}

/** What happened: `Fell to ₹3,800.00 around 23 Dec 2026, 11:20 IST`. */
export function describeHit(alert: Alert, { at, price }: Hit) {
  const { market } = parseSymbol(alert.symbol)
  const time = formatStoryTime(at, market)
  const shown = formatValue(price, market, alert.type)
  if (alert.kind === 'move') {
    return `Moved at least ${formatShare(alert.limit)}, to ${shown}, around ${time}`
  }
  return `${alert.way === 'up' ? 'Rose' : 'Fell'} to ${shown} around ${time}`
}

const LARGEST_PRICE = 1e9

/** Reads a typed price or percentage. Null if it can't be used. */
export function parseWish(kind: Alert['kind'], text: string): number | null {
  const typed = text.replace(/[\s,₹$%]/g, '')
  if (!/^(\d+(\.\d{0,2})?|\.\d{1,2})$/.test(typed)) return null
  const amount = Number(typed)
  if (kind === 'price') return amount > 0 && amount <= LARGEST_PRICE ? amount : null
  // Percentages are shown with one decimal
  if (/\.\d\d$/.test(typed)) return null
  return amount >= 0.1 && amount <= 100 ? Number((amount / 100).toFixed(3)) : null
}
