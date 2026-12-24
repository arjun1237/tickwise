import type { Market, Stock } from '@/lib/schemas/market-data'

export interface ComparedStock {
  stock: Stock
  /** Its colour, from 0 */
  slot: number
}

export const marketsOf = (compared: ComparedStock[]): Market[] =>
  [...new Set(compared.map(({ stock }) => stock.market))].sort()

/** For elements. The chart takes the same colours from `useChartColors()`. */
export const slotColour = (slot: number) => `var(--series-${slot + 1})`
