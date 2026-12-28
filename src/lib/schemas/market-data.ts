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

/** A fund that trades like a stock. What it holds and costs is in `etfProfileSchema`. */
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

/** The year before the latest session, for every stock, ETF or trust of a market. */
export const marketYearSchema = z.object({
  /** When the latest session opened. It isn't part of the closes. */
  today: z.number(),
  /** When each earlier session opened, oldest first. Goes back a little over a year. */
  times: z.array(z.number()),
  /** The ETFs or the trusts, if those were asked for. */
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

const basketSchema = z.object({
  /** All companies in it, covered or not. Can be a rough figure for very large ones. */
  companyCount: z.number().int().positive(),
  /** The trading day whose close the weights are from. */
  weightsFrom: z.iso.date(),
  /** Stocks from the list of instruments only, the largest weight first. */
  companies: z.array(
    z.object({
      symbol: symbolSchema,
      /** Part of the whole, from 0 to 1. Adds up to less than 1 if some aren't covered. */
      weight: z.number().min(0).max(1),
    }),
  ),
})

/** The companies of an index that Tickwise covers, and how much each counts. */
export const indexCompaniesSchema = basketSchema.extend({ symbol: symbolSchema })

/** The index of an ETF, or something else that it follows. */
const tracksSchema = z.object({
  name: z.string().min(1),
  /** Null if it isn't in the list of instruments, as for gold. */
  symbol: symbolSchema.nullable(),
})

/** Part of the money that a fund takes each year, such as 0.0004 for 0.04%. */
const yearlyFeeSchema = z.number().min(0).max(1)

/** What an ETF follows, holds and charges. */
export const etfProfileSchema = z.object({
  symbol: symbolSchema,
  /** The company that runs the fund. */
  fundHouse: z.string().min(1),
  tracks: tracksSchema,
  yearlyFee: yearlyFeeSchema,
  /** The day the fee was valid on. */
  feeFrom: z.iso.date(),
  /** Null if it holds something other than companies. */
  companies: basketSchema.nullable(),
  /** Null if it doesn't hold gold. */
  gold: z.object({ gramsPerUnit: z.number().positive() }).nullable(),
})

/** What is inside an ETF: companies of several sectors, of a single one, or gold. */
export const etfHoldingSchema = z.enum(['manySectors', 'oneSector', 'gold'])

/** The figures to filter an ETF by, in one list for a whole market. */
export const etfFactsSchema = z.object({
  symbol: symbolSchema,
  tracks: tracksSchema,
  yearlyFee: yearlyFeeSchema,
  /** Null for anything else, such as bonds. */
  holds: etfHoldingSchema.nullable(),
  /** Null if it holds something other than companies. */
  companies: z
    .object({
      companyCount: z.number().int().positive(),
      /** Part of the fund that is in its largest company, from 0 to 1. */
      largestWeight: z.number().min(0).max(1),
    })
    .nullable(),
})

/** What a REIT or an InvIT mostly owns. */
export const trustHoldingSchema = z.enum([
  'offices',
  'malls',
  'shops',
  'warehouses',
  'storage',
  'healthCare',
  'leisure',
  'dataCentres',
  'towers',
  'powerLines',
  'roads',
])

/** Where the money of a payout comes from. */
export const payoutKindSchema = z.enum([
  /** What US tax rules count as ordinary income: mostly rent */
  'income',
  'dividend',
  'interest',
  /** From selling something for more than it cost */
  'capitalGain',
  'other',
  /** Counts as the investor's own money coming back, not as something earned */
  'ownMoney',
])

export const trustPayoutSchema = z.object({
  /** Whoever buys on this day or later doesn't get the payout. */
  exDate: z.iso.date(),
  /** Per unit or share, before tax. */
  amount: z.number().positive(),
  /** Add up to `amount`. Null until the trust says what it was made of. */
  parts: z
    .array(z.object({ kind: payoutKindSchema, amount: z.number().positive() }))
    .min(1)
    .nullable(),
})

/** What a REIT or an InvIT owns and has paid out. */
export const trustProfileSchema = z.object({
  symbol: symbolSchema,
  /** Null for anything else, or a mix without a main part. */
  owns: trustHoldingSchema.nullable(),
  /** The same in more detail, as a sentence without a full stop. */
  description: z.string().min(1),
  /** How much of its space is let, and when. Null where that says nothing, as for roads. */
  occupancy: z.object({ share: z.number().min(0).max(1), from: z.iso.date() }).nullable(),
  /** How many payouts a full year usually has. */
  payoutsPerYear: z.number().int().positive(),
  /** Oldest first, only those that no longer come with the unit. */
  payouts: z.array(trustPayoutSchema),
})

/** The figures to filter a REIT or an InvIT by, in one list for a whole market. */
export const trustFactsSchema = trustProfileSchema.pick({
  symbol: true,
  owns: true,
  payoutsPerYear: true,
  /** At least since 1 January of the year before last, for a year whose split is known. */
  payouts: true,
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
export type MarketIndex = z.infer<typeof indexSchema>
export type Etf = z.infer<typeof etfSchema>
export type EtfProfile = z.infer<typeof etfProfileSchema>
export type EtfHolding = z.infer<typeof etfHoldingSchema>
export type EtfFacts = z.infer<typeof etfFactsSchema>
export type Trust = z.infer<typeof trustSchema>
export type TrustHolding = z.infer<typeof trustHoldingSchema>
export type TrustProfile = z.infer<typeof trustProfileSchema>
export type TrustFacts = z.infer<typeof trustFactsSchema>
export type TrustPayout = z.infer<typeof trustPayoutSchema>
export type PayoutKind = z.infer<typeof payoutKindSchema>
export type Instrument = z.infer<typeof instrumentSchema>
export type InstrumentType = z.infer<typeof instrumentTypeSchema>
export type Quote = z.infer<typeof quoteSchema>
export type Timeframe = z.infer<typeof timeframeSchema>
export type Candle = z.infer<typeof candleSchema>
export type MarketDay = z.infer<typeof marketDaySchema>
export type MarketYear = z.infer<typeof marketYearSchema>
export type IndexCompanies = z.infer<typeof indexCompaniesSchema>
export type StreamRequest = z.infer<typeof streamRequestSchema>
export type StreamMessage = z.infer<typeof streamMessageSchema>
