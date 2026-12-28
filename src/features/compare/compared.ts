import type { Comparable } from '@/lib/market/comparison'
import { trustNoun } from '@/lib/market/instruments'
import type { Etf, Stock, Trust } from '@/lib/schemas/market-data'

export interface Compared<Item extends Comparable = Comparable> {
  instrument: Item
  /** Its colour, from 0 */
  slot: number
}
export type ComparedStock = Compared<Stock>
export type ComparedEtf = Compared<Etf>
export type ComparedTrust = Compared<Trust>

// Only one type is ever compared, so the first one tells
export const areStocks = (compared: Compared[]): compared is ComparedStock[] =>
  compared[0]?.instrument.type === 'stock'
export const areEtfs = (compared: Compared[]): compared is ComparedEtf[] =>
  compared[0]?.instrument.type === 'etf'
export const areTrusts = (compared: Compared[]): compared is ComparedTrust[] =>
  compared[0]?.instrument.type === 'trust'

/** What to call each of them, where they can be of two kinds: a REIT or an InvIT. */
export const kindOf = (instrument: Comparable) =>
  instrument.type === 'trust' ? trustNoun(instrument) : null

/** The name for a sentence. Says REIT or InvIT, unless the name does. */
export function fullName(instrument: Comparable) {
  const kind = kindOf(instrument)
  return kind && !instrument.name.includes(kind) ? `${instrument.name} (${kind})` : instrument.name
}

/** For elements. The chart takes the same colours from `useChartColors()`. */
export const slotColour = (slot: number) => `var(--series-${slot + 1})`
