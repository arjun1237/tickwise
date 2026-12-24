import { markets } from '@/lib/market/markets'
import type { Market } from '@/lib/schemas/market-data'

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
const priceMoves = money({ signDisplay: 'exceptZero' })
const levels = perMarket(
  (market) =>
    new Intl.NumberFormat(markets[market].locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }),
)
const percents = new Intl.NumberFormat('en', {
  style: 'percent',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: 'exceptZero',
})

/** `₹1,23,456.70` or `$123,456.70`. */
export const formatPrice = (price: number, market: Market) =>
  withMinus(prices[market].format(price))

/** A move in money, with its sign: `+₹36.20`. */
export const formatPriceMove = (move: number, market: Market) =>
  withMinus(priceMoves[market].format(move))

/** An index level: like a price, but without a currency. */
export const formatLevel = (level: number, market: Market) =>
  withMinus(levels[market].format(level))

/** `+1.24%` from 0.0124. Always has a sign, unless it rounds to zero. */
export const formatPercent = (ratio: number) => withMinus(percents.format(ratio))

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
  const shown = format[market].format(unit ? value / unit.size : value)
  return withMinus(shown + (unit?.suffix ?? ''))
}

const shortMoney = money({ minimumFractionDigits: 0, maximumFractionDigits: 2 })
const shortCounts = perMarket(
  (market) => new Intl.NumberFormat(markets[market].locale, { maximumFractionDigits: 2 }),
)

/** Large amounts in the units each market uses: `₹18,94,321 Cr` or `$2.95T`. */
export const formatAmount = (amount: number, market: Market) => shorten(amount, market, shortMoney)

/** Large counts, such as traded shares: `1.25 Cr` or `12.5M`. */
export const formatCount = (count: number, market: Market) => shorten(count, market, shortCounts)
