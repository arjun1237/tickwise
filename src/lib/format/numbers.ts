import { markets } from '@/lib/market/markets'
import type { InstrumentType, Market } from '@/lib/schemas/market-data'

// A real minus sign lines up with the plus sign and is read out as "minus"
const withMinus = (text: string) => text.replace('-', '−')

const perMarket = <T>(create: (market: Market) => T): Record<Market, T> => ({
  IN: create('IN'),
  US: create('US'),
})

const money = (extra: Intl.NumberFormatOptions) =>
  perMarket((market) => {
    const { locale, currency } = markets[market]
    return new Intl.NumberFormat(locale, { style: 'currency', currency, ...extra })
  })

const prices = money({})
const roundMoney = money({ maximumFractionDigits: 0 })
const priceMoves = money({ signDisplay: 'exceptZero' })
const levelFormat = (extra: Intl.NumberFormatOptions = {}) =>
  perMarket(
    (market) =>
      new Intl.NumberFormat(markets[market].locale, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
        ...extra,
      }),
  )
const levels = levelFormat()
const levelMoves = levelFormat({ signDisplay: 'exceptZero' })
const decimals = (digits: number, extra: Intl.NumberFormatOptions = {}) =>
  new Intl.NumberFormat('en', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    ...extra,
  })
const percents = decimals(2, { style: 'percent', signDisplay: 'exceptZero' })
const growths = decimals(1, { style: 'percent', signDisplay: 'exceptZero' })
const shares = decimals(1, { style: 'percent' })
const roughShares = decimals(0, { style: 'percent' })
const fees = decimals(2, { style: 'percent', maximumFractionDigits: 4 })
const weights = new Intl.NumberFormat('en', { maximumSignificantDigits: 2 })
const points = decimals(1, { signDisplay: 'exceptZero' })
const scores = decimals(0, { signDisplay: 'exceptZero' })
const ratios = { 1: decimals(1), 2: decimals(2) }

/** `₹1,23,456.70` or `$123,456.70`. */
export const formatPrice = (price: number, market: Market) =>
  withMinus(prices[market].format(price))

/** Money without decimals, for amounts that are only a rough guide: `₹47,500`. */
export const formatRoundMoney = (amount: number, market: Market) =>
  withMinus(roundMoney[market].format(amount))

/** Money that can be small: cents count below 100, and only make it harder to read above. */
export const formatCost = (amount: number, market: Market) =>
  (Math.abs(amount) < 100 ? formatPrice : formatRoundMoney)(amount, market)

/** A move in money, with its sign: `+₹36.20`. */
export const formatPriceMove = (move: number, market: Market) =>
  withMinus(priceMoves[market].format(move))

/** An index level: like a price, but without a currency. */
export const formatLevel = (level: number, market: Market) =>
  withMinus(levels[market].format(level))

/** The price of a stock or a fund, or the level of an index. */
export const formatValue = (value: number, market: Market, type?: InstrumentType) =>
  (type === 'index' ? formatLevel : formatPrice)(value, market)

/** A move in index points, with its sign: `+1,024.35`. */
export const formatLevelMove = (points: number, market: Market) =>
  withMinus(levelMoves[market].format(points))

/** `+1.24%` from 0.0124. Always has a sign, unless it rounds to zero. */
export const formatPercent = (ratio: number) => withMinus(percents.format(ratio))

/** A change over months or years, where hundredths don't matter: `+11.2%` from 0.1124. */
export const formatGrowth = (ratio: number) => withMinus(growths.format(ratio))

/** A part of a whole, without a plus sign: `16.8%` from 0.168. */
export const formatShare = (ratio: number) => withMinus(shares.format(ratio))

/** The yearly fee of a fund, where hundredths matter: `0.04%` or `0.0945%`. */
export const formatFee = (ratio: number) => fees.format(ratio)

/** A small weight that is only known roughly: `0.092` from 0.09169. */
export const formatWeight = (weight: number) => weights.format(weight)

/** A share that is only known roughly, such as a win rate: `46%` from 0.4562. */
export const formatRoughShare = (ratio: number) => withMinus(roughShares.format(ratio))

/** The difference between two shares: `+0.8 pts` from 0.008. */
export const formatPoints = (difference: number) =>
  `${withMinus(points.format(difference * 100))} pts`

/** Points won or lost in a game: `+36`. */
export const formatScore = (score: number) => withMinus(scores.format(score))

/** A plain ratio, such as `24.6` for a P/E. */
export const formatRatio = (ratio: number, digits: 1 | 2 = 1) =>
  withMinus(ratios[digits].format(ratio))

/** Which way a ratio moved, once rounded the way `formatPercent` shows it. */
export function direction(ratio: number): 'up' | 'down' | 'flat' {
  const shown = Math.round(Math.abs(ratio) * 10_000)
  if (shown === 0) return 'flat'
  return ratio > 0 ? 'up' : 'down'
}

const units = {
  IN: [
    { size: 1e7, suffix: ' Cr' },
    { size: 1e5, suffix: ' L' },
  ],
  US: [
    { size: 1e12, suffix: 'T' },
    { size: 1e9, suffix: 'B' },
    { size: 1e6, suffix: 'M' },
    { size: 1e3, suffix: 'K' },
  ],
}

const shorten = (value: number, market: Market, format: Record<Market, Intl.NumberFormat>) => {
  // Compare the rounded number, so 99.999 lakh becomes 1 crore and not 100 lakh
  const unit = units[market].find(({ size }) => Math.round((Math.abs(value) / size) * 100) >= 100)
  const scaled = unit ? value / unit.size : value
  // Fractions of a large number of units are noise: 19,34,452 Cr, not 19,34,451.75 Cr
  const shown = format[market].format(
    unit && Math.abs(scaled) >= 1000 ? Math.round(scaled) : scaled,
  )
  return withMinus(shown + (unit?.suffix ?? ''))
}

const shortMoney = money({ minimumFractionDigits: 0, maximumFractionDigits: 2 })
const shortCounts = perMarket(
  (market) => new Intl.NumberFormat(markets[market].locale, { maximumFractionDigits: 2 }),
)

/** Large amounts in the units each market uses: `₹18,94,321 Cr` or `$2.95T`. */
export const formatAmount = (amount: number, market: Market) => shorten(amount, market, shortMoney)

const exactCounts = perMarket(
  (market) => new Intl.NumberFormat(markets[market].locale, { maximumFractionDigits: 0 }),
)

/** A count in full, where the exact number matters: `3,350`. */
export const formatExactCount = (count: number, market: Market) => exactCounts[market].format(count)

/** Large counts, such as traded shares: `1.25 Cr` or `12.5M`. */
export const formatCount = (count: number, market: Market) => shorten(count, market, shortCounts)
