import { z } from 'zod'

import {
  instrumentSchema,
  type Instrument,
  type InstrumentType,
  type Market,
} from '@/lib/schemas/market-data'

import indian from './in.json'
import basketData from './index-companies.json'
import american from './us.json'

const fixtureSchema = instrumentSchema.and(
  z.object({
    /** Rough price level for the simulator to start from. Not a market price. */
    basePrice: z.number().positive(),
  }),
)

/** Anything the simulator can price. */
export type SimulatedInstrument = z.infer<typeof fixtureSchema>

/** Real companies and indices. Everything the simulator produces for them is invented. */
export const instruments = z.array(fixtureSchema).parse([...indian, ...american])

export const stocks = instruments.filter((instrument) => instrument.type === 'stock')

const bySymbol = new Map(instruments.map((instrument) => [instrument.symbol, instrument]))

export const findInstrument = (symbol: string) => bySymbol.get(symbol)

/**
 * What each index is made of, on the day that every instrument is at its `basePrice`. Who is in
 * an index is real, as of December 2026. The weights are rough, and the number of companies in
 * the Nasdaq Composite is too.
 */
const baskets = z
  .record(
    z.string(),
    z.object({
      companyCount: z.number().int().positive(),
      weights: z.record(z.string(), z.number().positive().max(1)),
    }),
  )
  .parse(basketData)

/** The covered companies of an index with their weights, or undefined for anything else. */
export function findBasket(symbol: string) {
  const basket = baskets[symbol]
  if (!basket) return undefined
  const members = Object.entries(basket.weights).map(([member, weight]) => {
    const stock = findInstrument(member)
    if (stock?.type !== 'stock') throw new Error(`${symbol} lists ${member}, which isn't a stock`)
    return { stock, weight }
  })
  return { companyCount: basket.companyCount, members }
}

/** What the API lists for a market: the given types, or every type without any. */
export const listInstruments = (market: Market, types: InstrumentType[]): Instrument[] =>
  instruments
    .filter((instrument) => instrument.market === market)
    .filter(({ type }) => types.length === 0 || types.includes(type))
    // Leaves out what only the simulator knows
    .map((instrument) => instrumentSchema.parse(instrument))
