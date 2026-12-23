import { z } from 'zod'

import { stockSchema } from '@/lib/schemas/market-data'

import indian from './in.json'
import american from './us.json'

const fixtureSchema = stockSchema.extend({
  /** Rough price level for the simulator to start from. Not a market price. */
  basePrice: z.number().positive(),
})

export type StockFixture = z.infer<typeof fixtureSchema>

/** Real companies. Everything the simulator produces for them is invented. */
export const stocks = z.array(fixtureSchema).parse([...indian, ...american])

const bySymbol = new Map(stocks.map((stock) => [stock.symbol, stock]))

export const findStock = (symbol: string) => bySymbol.get(symbol)
