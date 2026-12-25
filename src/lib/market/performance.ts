import type { Dividend } from '@/lib/schemas/fundamentals'
import type { Candle } from '@/lib/schemas/market-data'

export const performanceRanges = ['1M', '6M', 'YTD', '1Y', '3Y', '5Y'] as const
export type PerformanceRange = (typeof performanceRanges)[number]

const DAY = 86_400_000
const months = { '1M': 1, '6M': 6, '1Y': 12, '3Y': 36, '5Y': 60 }

/** Midnight UTC of the day `count` months earlier, or of the last day of a shorter month. */
function monthsBefore(date: number, count: number) {
  const day = new Date(date)
  const [year, month] = [day.getUTCFullYear(), day.getUTCMonth() - count]
  const lastOfMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  return Date.UTC(year, month, Math.min(day.getUTCDate(), lastOfMonth))
}

/** The day whose close a range is measured from. For YTD that is the last one of the old year. */
export const rangeStart = (range: PerformanceRange, end: number) =>
  range === 'YTD'
    ? Date.UTC(new Date(end).getUTCFullYear() - 1, 11, 31)
    : monthsBefore(end, months[range])

export interface StockPerformance {
  /** Change since the start as a ratio, one for each date */
  changes: number[]
  /** The deepest fall from an earlier close, zero or negative */
  worstFall: number
}

export interface Performance {
  /** Midnight UTC of every day that any of the stocks traded, from the shared start */
  dates: number[]
  /** In the order of the histories */
  stocks: StockPerformance[]
  /** Starts later than the range, because one of the stocks has no older prices */
  isShortened: boolean
}

/** Trading in India and the US starts and ends within one UTC day, so it is the local date too. */
const dayOf = ({ time }: Candle) => Math.floor(time / DAY) * DAY

/**
 * How stocks did since the same day, whatever their price. Expects daily candles,
 * oldest first. A stock keeps its last close on days when only others traded. Nothing if
 * a stock has no candles.
 *
 * With `dividends`, in the order of the histories, each payment buys more of the same stock at
 * the close of its ex-dividend date. That is the usual way to measure a total return.
 */
export function comparePerformance(
  histories: Candle[][],
  range: PerformanceRange,
  dividends?: Dividend[][],
): Performance | null {
  if (histories.length === 0 || histories.some((candles) => candles.length === 0)) return null
  const wanted = rangeStart(range, Math.max(...histories.map((candles) => dayOf(candles.at(-1)!))))
  const available = Math.max(...histories.map((candles) => dayOf(candles[0]!)))
  const start = Math.max(wanted, available)

  const traded = new Set(histories.flatMap((candles) => candles.map(dayOf)))
  const dates = [start, ...[...traded].filter((date) => date > start).sort((a, b) => a - b)]

  const stocks = histories.map((candles, i) => {
    let next = candles.findIndex((candle) => dayOf(candle) > start)
    if (next === -1) next = candles.length
    // There always is one: no history starts after `start`
    const first = candles[next - 1]!
    const base = first.close
    // Who holds the stock at the first close gets every payment with a later date
    const payments = (dividends?.[i] ?? []).filter(
      ({ exDate }) => Date.parse(exDate) > dayOf(first),
    )
    let paid = 0
    let shares = 1
    let [value, highest, worstFall] = [base, base, 0]
    const changes = dates.map((date) => {
      const candle = candles[next]
      if (candle && dayOf(candle) <= date) {
        for (; paid < payments.length && Date.parse(payments[paid]!.exDate) <= date; paid++) {
          shares *= 1 + payments[paid]!.amount / candle.close
        }
        value = shares * candle.close
        next++
      }
      highest = Math.max(highest, value)
      worstFall = Math.min(worstFall, value / highest - 1)
      return value / base - 1
    })
    return { changes, worstFall }
  })
  return { dates, stocks, isShortened: available > wanted }
}
