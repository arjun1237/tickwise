import type { Comparable } from '@/lib/market/comparison'
import type { Etf, Stock } from '@/lib/schemas/market-data'

export interface Compared<Item extends Comparable = Comparable> {
  instrument: Item
  /** Its colour, from 0 */
  slot: number
}
export type ComparedStock = Compared<Stock>
export type ComparedEtf = Compared<Etf>

// Only one type is ever compared, so the first one tells
export const areStocks = (compared: Compared[]): compared is ComparedStock[] =>
  compared[0]?.instrument.type === 'stock'
export const areEtfs = (compared: Compared[]): compared is ComparedEtf[] =>
  compared[0]?.instrument.type === 'etf'

/** For elements. The chart takes the same colours from `useChartColors()`. */
export const slotColour = (slot: number) => `var(--series-${slot + 1})`
