import { z } from 'zod'

import { symbolSchema } from './market-data'

/** A company's yearly accounts. Amounts are in the currency of its market. */
export const financialYearSchema = z.object({
  /** Last day of the financial year: in India usually 31 March. */
  endDate: z.iso.date(),
  /** When the figures came out, which is weeks after the year ended. */
  publishedOn: z.iso.date(),
  revenue: z.number().positive(),
  /** Negative for a loss. */
  netProfit: z.number(),
  /** What belongs to the shareholders. Negative if the company owes more than it owns. */
  equity: z.number(),
  /** Nothing for financial companies: they borrow to lend, so their debt says little. */
  debt: z.number().nonnegative().nullable(),
  earningsPerShare: z.number(),
  dividendPerShare: z.number().nonnegative(),
  /** Share price at the end of the year. */
  closingPrice: z.number().positive(),
})

/** One cash payment to shareholders, in the currency of the market. */
export const dividendSchema = z.object({
  /** Whoever buys on this day or later doesn't get the payment. */
  exDate: z.iso.date(),
  /** Per share, adjusted for later splits like the prices. */
  amount: z.number().positive(),
})

/** Ratios that depend on the price or the accounts. Nothing where one can't be worked out. */
export const keyRatiosSchema = z.object({
  priceToEarnings: z.number().nullable(),
  returnOnEquity: z.number().nullable(),
  debtToEquity: z.number().nullable(),
  /** Average yearly growth of the profit per share over 3 years. */
  earningsGrowth: z.number().nullable(),
  dividendYield: z.number().nullable(),
})

/** The key figures of one company, as sent for a whole market. */
export const companyRatiosSchema = z.object({
  symbol: symbolSchema,
  ratios: keyRatiosSchema,
  /** Of the price since the close a year ago. Nothing for a stock with a shorter history. */
  yearChange: z.number().nullable(),
  /** In how many of the last years, ten at most, the net profit was higher than the year before. */
  profitRises: z.object({ risen: z.number().int(), years: z.number().int() }),
})

/** India reports promoters and two kinds of institutions, the US insiders and institutions. */
export const holderSchema = z.enum([
  'promoters',
  'foreignInstitutions',
  'domesticInstitutions',
  'insiders',
  'institutions',
  'public',
])

export const shareholdingSchema = z.object({
  /** Last day of the quarter. */
  endDate: z.iso.date(),
  /** Shares add up to 1. */
  holdings: z.array(z.object({ holder: holderSchema, share: z.number().min(0).max(1) })),
})

export const fundamentalsSchema = z.object({
  symbol: symbolSchema,
  /** Oldest first. One more than the ten on screen, so the first of those has a growth rate. */
  years: z.array(financialYearSchema).min(1).max(11),
  /** Medians of the sector in the same market. Nothing if it has too few companies. */
  sector: keyRatiosSchema.nullable(),
  /** The last five quarters, oldest first. */
  shareholding: z.array(shareholdingSchema).min(1),
})

export type FinancialYear = z.infer<typeof financialYearSchema>
export type Dividend = z.infer<typeof dividendSchema>
export type KeyRatios = z.infer<typeof keyRatiosSchema>
export type CompanyRatios = z.infer<typeof companyRatiosSchema>
export type Holder = z.infer<typeof holderSchema>
export type Shareholding = z.infer<typeof shareholdingSchema>
export type Fundamentals = z.infer<typeof fundamentalsSchema>
