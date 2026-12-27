import { z } from 'zod'

import {
  instrumentSchema,
  type Instrument,
  type InstrumentType,
  type Market,
} from '@/lib/schemas/market-data'

import indian from './in.json'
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

/** What the API lists for a market: the given types, or every type without any. */
export const listInstruments = (market: Market, types: InstrumentType[]): Instrument[] =>
  instruments
    .filter((instrument) => instrument.market === market)
    .filter(({ type }) => types.length === 0 || types.includes(type))
    // Leaves out what only the simulator knows
    .map((instrument) => instrumentSchema.parse(instrument))
