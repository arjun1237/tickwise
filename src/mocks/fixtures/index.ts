import { z } from 'zod'

import {
  instrumentSchema,
  payoutKindSchema,
  trustHoldingSchema,
  type Instrument,
  type InstrumentType,
  type Market,
} from '@/lib/schemas/market-data'

import indian from './in.json'
import etfData from './etfs.json'
import basketData from './index-companies.json'
import trustData from './trusts.json'
import american from './us.json'

const fixtureSchema = instrumentSchema.and(
  z.object({
    /** Rough price level for the simulator to start from. Not a market price. */
    basePrice: z.number().positive(),
  }),
)

/** Anything the simulator can price. */
export type SimulatedInstrument = z.infer<typeof fixtureSchema>

/** Real companies, indices and funds. Everything the simulator produces for them is invented. */
export const instruments = z.array(fixtureSchema).parse([...indian, ...american])

export const stocks = instruments.filter((instrument) => instrument.type === 'stock')

export const etfs = instruments.filter((instrument) => instrument.type === 'etf')
export const trusts = instruments.filter((instrument) => instrument.type === 'trust')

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

/**
 * Who runs each ETF, what it follows and what it charges, looked up on `feeFrom`. An index as
 * `basket` says what is inside. Without one, the fund holds gold.
 */
const funds = z
  .record(
    z.string(),
    z.object({
      fundHouse: z.string(),
      tracks: z.object({ name: z.string(), basket: z.string().optional() }),
      yearlyFee: z.number(),
      feeFrom: z.string(),
      /** Only if the fund holds fewer companies than its index has */
      companyCount: z.number().optional(),
      gramsPerUnit: z.number().optional(),
    }),
  )
  .parse(etfData)

export function findFund(symbol: string) {
  const fund = funds[symbol]
  if (!fund) throw new Error(`No fund details for ${symbol}`)
  return fund
}

/**
 * The index that an ETF follows, or undefined for gold. Tickwise has no page for some of them,
 * so those exist only here, at a level that nobody sees.
 */
export function followedIndex({ symbol, market }: SimulatedInstrument) {
  const { name, basket } = findFund(symbol).tracks
  if (!basket) return undefined
  return (
    findInstrument(basket) ??
    ({ type: 'index', symbol: basket, name, market, basePrice: 10_000 } as const)
  )
}

/**
 * What each REIT and InvIT owns, looked up on 2026-12-28. How its payouts are split starts from
 * the last split it had published, for the quarter or year until `mixFrom`. What it pays is made
 * up, from a rough yield on the `basePrice`.
 */
const trustDetails = z
  .record(
    z.string(),
    z.object({
      owns: trustHoldingSchema,
      description: z.string(),
      occupancy: z.object({ share: z.number(), from: z.string() }).nullable(),
      /** The month of its first payout, or of the first simulated one */
      firstPayout: z.string(),
      months: z.array(z.number().int().min(1).max(12)),
      payoutYield: z.number().positive(),
      mix: z.partialRecord(payoutKindSchema, z.number().positive()),
      mixFrom: z.string(),
    }),
  )
  .parse(trustData)

export function findTrust(symbol: string) {
  const trust = trustDetails[symbol]
  if (!trust) throw new Error(`No trust details for ${symbol}`)
  return trust
}

/** What the API lists for a market: the given types, or every type without any. */
export const listInstruments = (market: Market, types: InstrumentType[]): Instrument[] =>
  instruments
    .filter((instrument) => instrument.market === market)
    .filter(({ type }) => types.length === 0 || types.includes(type))
    // Leaves out what only the simulator knows
    .map((instrument) => instrumentSchema.parse(instrument))
