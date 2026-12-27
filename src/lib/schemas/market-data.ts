import { z } from 'zod'

import { symbolPattern } from '@/lib/market/symbols'

// The contract between the UI and any backend, simulated or real.
// All times are milliseconds since the Unix epoch, in UTC.

export const marketSchema = z.enum(['IN', 'US'])

export const sectorSchema = z.enum([
  'Communication',
  'Consumer Discretionary',
  'Consumer Staples',
  'Energy',
  'Financials',
  'Health Care',
  'Industrials',
  'Materials',
  'Technology',
  'Utilities',
])

/** Such as `NSE:RELIANCE` or `NASDAQ:AAPL`. */
export const symbolSchema = z.string().regex(symbolPattern)

export const instrumentTypeSchema = z.enum(['stock', 'index', 'etf', 'trust'])

/** What every instrument has. */
const listedSchema = z.object({
  symbol: symbolSchema,
  name: z.string().min(1),
  market: marketSchema,
})

export const stockSchema = listedSchema.extend({
  type: z.literal('stock'),
  sector: sectorSchema,
  /** Times the price, this is what the whole company is worth. */
  sharesOutstanding: z.number().int().positive(),
})

/** A figure that follows a group of stocks. Nobody can buy it directly. */
export const indexSchema = listedSchema.extend({ type: z.literal('index') })

export const etfSchema = listedSchema.extend({ type: z.literal('etf') })

/** Owns property (REIT) or infrastructure (InvIT, only in India) and pays out what it earns. */
export const trustSchema = listedSchema.extend({
  type: z.literal('trust'),
  kind: z.enum(['reit', 'invit']),
})

/** Anything with a price. The type decides which pages and lists it belongs to. */
export const instrumentSchema = z.discriminatedUnion('type', [
  stockSchema,
  indexSchema,
  etfSchema,
  trustSchema,
])

export const quoteSchema = z.object({
  symbol: symbolSchema,
  price: z.number().positive(),
  previousClose: z.number().positive(),
  open: z.number().positive(),
  high: z.number().positive(),
  low: z.number().positive(),
  /** Shares traded so far in the session. */
  volume: z.number().nonnegative(),
  /** When the price last changed. */
  time: z.number(),
})

export const timeframeSchema = z.enum(['1m', '5m', '15m', '1h', '1D', '1W', '1M'])

export const candleSchema = z.object({
  /** Start of the candle. */
  time: z.number(),
  open: z.number(),
  high: z.number(),
  low: z.number(),
  close: z.number(),
  volume: z.number(),
})

/** The session in progress, or the last one, for every stock of a market. */
export const marketDaySchema = z.object({
  /** The open, then every five minutes, then the latest price or the close. */
  times: z.array(z.number()).min(1),
  stocks: z.array(
    z.object({
      symbol: symbolSchema,
      previousClose: z.number().positive(),
      /** One for each of `times`. */
      prices: z.array(z.number().positive()),
    }),
  ),
})

/** The year before the latest session, for every stock of a market. */
export const marketYearSchema = z.object({
  /** When the latest session opened. It isn't part of the closes. */
  today: z.number(),
  /** When each earlier session opened, oldest first. Goes back a little over a year. */
  times: z.array(z.number()),
  stocks: z.array(
    z.object({
      symbol: symbolSchema,
      /** One for each of `times`. */
      closes: z.array(z.number().positive()),
      /** The lowest and highest price in the 365 days before the latest session. */
      low: z.number().positive(),
      high: z.number().positive(),
    }),
  ),
})

/** Sent by the browser over the live stream. */
export const streamRequestSchema = z.object({
  type: z.enum(['subscribe', 'unsubscribe']),
  symbols: z.array(symbolSchema),
})

/** Sent by the server over the live stream. Holds only the quotes that changed. */
export const streamMessageSchema = z.object({
  type: z.literal('quotes'),
  quotes: z.array(quoteSchema),
})

export type Market = z.infer<typeof marketSchema>
export type Sector = z.infer<typeof sectorSchema>
export type Stock = z.infer<typeof stockSchema>
export type Instrument = z.infer<typeof instrumentSchema>
export type InstrumentType = z.infer<typeof instrumentTypeSchema>
export type Quote = z.infer<typeof quoteSchema>
export type Timeframe = z.infer<typeof timeframeSchema>
export type Candle = z.infer<typeof candleSchema>
export type MarketDay = z.infer<typeof marketDaySchema>
export type MarketYear = z.infer<typeof marketYearSchema>
export type StreamRequest = z.infer<typeof streamRequestSchema>
export type StreamMessage = z.infer<typeof streamMessageSchema>
