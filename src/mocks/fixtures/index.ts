import { z } from 'zod'

import { markets } from '@/lib/market/markets'
import { marketSchema, stockSchema, type Market } from '@/lib/schemas/market-data'

import indian from './in.json'
import american from './us.json'

const fixtureSchema = stockSchema.extend({
  /** Rough price level for the simulator to start from. Not a market price. */
  basePrice: z.number().positive(),
})

/** Anything the simulator can price. */
export interface Instrument {
  symbol: string
  market: Market
  basePrice: number
  isIndex?: boolean
}

/** Real companies. Everything the simulator produces for them is invented. */
export const stocks = z.array(fixtureSchema).parse([...indian, ...american])

const indexLevels: Record<string, number> = {
  'NSE:NIFTY': 26000,
  'BSE:SENSEX': 85000,
  'NSE:BANKNIFTY': 59000,
  'SP:SPX': 6900,
  'NASDAQ:IXIC': 23500,
  'DJ:DJI': 48000,
}

const indices: Instrument[] = marketSchema.options.flatMap((market) =>
  markets[market].indices.map(({ symbol }) => {
    const basePrice = indexLevels[symbol]
    if (!basePrice) throw new Error(`No simulated level for ${symbol}`)
    return { symbol, market, basePrice, isIndex: true }
  }),
)

export const instruments: Instrument[] = [...indices, ...stocks]

const bySymbol = new Map(instruments.map((instrument) => [instrument.symbol, instrument]))

export const findInstrument = (symbol: string) => bySymbol.get(symbol)
