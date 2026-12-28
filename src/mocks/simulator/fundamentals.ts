import { latestSession, marketDate, tradingDaysBetween } from '@/lib/market/sessions'
import type {
  CompanyRatios,
  Dividend,
  FinancialYear,
  Fundamentals,
  Holder,
  Shareholding,
} from '@/lib/schemas/fundamentals'
import type { Market, Sector } from '@/lib/schemas/market-data'
import { keyRatios, profitRises, sectorMedians } from '@/lib/valuation/ratios'

import { stocks } from '../fixtures'
import { closeOn, quoteAt } from './prices'
import { seededRandom } from './random'

// Invented accounts. Profit follows the simulated share price with a delay and sales follow
// profit, so ratios stay believable. Each year depends only on the stock and earlier years, so
// history never changes when a new year is added.

type Company = (typeof stocks)[number]

/** Typical for the sector: made-up round numbers, not measured ones. */
const typical: Record<Sector, { pe: number; margin: number; roe: number; debt: number | null }> = {
  Communication: { pe: 24, margin: 0.18, roe: 0.18, debt: 0.7 },
  'Consumer Discretionary': { pe: 32, margin: 0.09, roe: 0.18, debt: 0.4 },
  'Consumer Staples': { pe: 34, margin: 0.14, roe: 0.26, debt: 0.4 },
  Energy: { pe: 13, margin: 0.09, roe: 0.13, debt: 0.4 },
  Financials: { pe: 16, margin: 0.24, roe: 0.15, debt: null },
  'Health Care': { pe: 27, margin: 0.16, roe: 0.18, debt: 0.4 },
  Industrials: { pe: 26, margin: 0.1, roe: 0.16, debt: 0.7 },
  Materials: { pe: 21, margin: 0.1, roe: 0.13, debt: 0.5 },
  Technology: { pe: 27, margin: 0.2, roe: 0.25, debt: 0.2 },
  Utilities: { pe: 17, margin: 0.14, roe: 0.12, debt: 1.4 },
}

/** The first year with a simulated share price. */
const FIRST_YEAR = 2016
const YEARS = 11
const QUARTERS = 5
/** Days between the end of a period and its figures. */
const RESULTS_DELAY = 60
const HOLDINGS_DELAY = 30

const publicationOf = (endDate: string, delay: number) =>
  new Date(Date.parse(endDate) + delay * 86_400_000).toISOString().slice(0, 10)
const isPublished = (endDate: string, delay: number, today: string) =>
  publicationOf(endDate, delay) <= today

const PER_UNIT = 100
const roundMoney = (amount: number) => Math.round(amount * PER_UNIT) / PER_UNIT

/** The first trading day on or after a date. No market is closed for more than ten days. */
export function tradingDayFrom(date: string, market: Market) {
  const end = new Date(Date.parse(date) + 10 * 86_400_000).toISOString().slice(0, 10)
  return tradingDaysBetween(date, end, market)[0]!
}

/**
 * When and how a company pays. Indian companies pay once the results of a year are out, and many
 * pay a part before it ends. US companies pay the same amount every quarter.
 */
function dividendPolicy(stock: Company) {
  const random = seededRandom(`${stock.symbol}|dividends`)
  const day = 6 + Math.floor(random.uniform() * 18)
  const paysEarly = random.uniform() < 0.6
  const earlyMonth = random.uniform() < 0.5 ? 11 : 2
  const finalMonth = random.uniform() < 0.5 ? 7 : 8

  /**
   * The payments for one financial year. Each only follows results that are out by then, so the
   * final one is missing while `earnings` is unknown.
   */
  return (year: number, payout: number, previous: number, earnings?: number): Dividend[] => {
    const pay = (inYear: number, month: number, perShare: number): Dividend => ({
      exDate: tradingDayFrom(
        `${inYear}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
        stock.market,
      ),
      amount: roundMoney(payout * perShare),
    })
    const payments =
      stock.market === 'US'
        ? [3, 6, 9, 12].map((month) => pay(year, month, previous / 4))
        : [
            ...(paysEarly
              ? [pay(earlyMonth === 11 ? year - 1 : year, earlyMonth, previous * 0.35)]
              : []),
            ...(earnings === undefined
              ? []
              : [pay(year, finalMonth, earnings * (paysEarly ? 0.65 : 1))]),
          ]
    return payments.filter(({ amount }) => amount > 0)
  }
}

/** Every published year, and every dividend up to today. */
function accounts(
  stock: Company,
  today: string,
): { years: FinancialYear[]; dividends: Dividend[] } {
  const years: FinancialYear[] = []
  const dividends: Dividend[] = []
  const random = seededRandom(`${stock.symbol}|company`)
  const vary = (value: number, spread: number) => value * Math.exp(random.normal() * spread)
  const base = typical[stock.sector]
  const pe = vary(base.pe, 0.2)
  const margin = Math.min(vary(base.margin, 0.25), 0.4)
  const roe = Math.min(vary(base.roe, 0.2), 0.45)
  const debt = base.debt === null ? null : vary(base.debt, 0.5)
  const debtTrend = -0.04 + random.normal() * 0.06
  const payout = random.uniform() < 0.12 ? 0 : 0.15 + random.uniform() * 0.4
  const paymentsFor = dividendPolicy(stock)

  let earnings: number | undefined
  let sales: number | undefined
  for (let year = FIRST_YEAR; ; year++) {
    const endDate = `${year}-${stock.market === 'IN' ? '03' : '12'}-31`
    if (!isPublished(endDate, RESULTS_DELAY, today)) break
    const noise = seededRandom(`${stock.symbol}|${year}`)

    const closingPrice = closeOn(stock, endDate)
    const level = Math.log(closingPrice)
    earnings = earnings === undefined ? level : earnings + 0.6 * (level - earnings)
    sales = sales === undefined ? earnings : sales + 0.5 * (earnings - sales)

    const wobble = noise.normal() * 0.05
    const earningsPerShare = roundMoney(Math.exp(earnings + wobble) / pe)
    const netProfit = Math.round(earningsPerShare * stock.sharesOutstanding)
    // How much better than usual the year was for its sales
    const strength = Math.exp(earnings + wobble - sales)
    const equity = Math.round(netProfit / (roe * Math.sqrt(strength)))
    const previous = years.at(-1)?.earningsPerShare ?? earningsPerShare
    const payments = paymentsFor(year, payout, previous, earningsPerShare)
    dividends.push(...payments)
    years.push({
      endDate,
      publishedOn: publicationOf(endDate, RESULTS_DELAY),
      revenue: Math.round(netProfit / (margin * strength)),
      netProfit,
      equity,
      debt:
        debt === null
          ? null
          : Math.round(equity * debt * Math.exp(debtTrend * (year - 2021) + noise.normal() * 0.05)),
      earningsPerShare,
      dividendPerShare: roundMoney(payments.reduce((sum, { amount }) => sum + amount, 0)),
      closingPrice,
    })
  }
  // The year in progress has no results yet, but may have paid already
  const latest = years.at(-1)!
  const nextYear = Number(latest.endDate.slice(0, 4)) + 1
  dividends.push(...paymentsFor(nextYear, payout, latest.earningsPerShare))
  return {
    years: years.slice(-YEARS),
    dividends: dividends
      .filter(({ exDate }) => exDate <= today)
      .sort((a, b) => a.exDate.localeCompare(b.exDate)),
  }
}

const financialYears = (stock: Company, today: string) => accounts(stock, today).years

const holders = {
  IN: ['promoters', 'foreignInstitutions', 'domesticInstitutions', 'public'],
  US: ['insiders', 'institutions', 'public'],
} as const satisfies Record<string, Holder[]>

function shareholding(stock: Company, today: string): Shareholding[] {
  const random = seededRandom(`${stock.symbol}|holders`)
  // The public holds whatever is left
  const usual =
    stock.market === 'IN'
      ? [
          0.35 + random.uniform() * 0.25,
          0.1 + random.uniform() * 0.1,
          0.08 + random.uniform() * 0.1,
        ]
      : [0.002 + random.uniform() * 0.05, 0.55 + random.uniform() * 0.25]

  const [year, month] = today.split('-').map(Number) as [number, number]
  const quarters: Shareholding[] = []
  for (let back = 0; quarters.length < QUARTERS; back++) {
    // Day 0 is the last day of the month before
    const end = new Date(Date.UTC(year, Math.floor((month - 1) / 3) * 3 - back * 3, 0))
    const endDate = end.toISOString().slice(0, 10)
    if (!isPublished(endDate, HOLDINGS_DELAY, today)) continue
    const noise = seededRandom(`${stock.symbol}|holders|${endDate}`)
    const shares = usual.map(
      (share) => Math.round(share * (1 + noise.normal() * 0.02) * 10_000) / 10_000,
    )
    const rest = 1 - shares.reduce((sum, share) => sum + share, 0)
    quarters.unshift({
      endDate,
      holdings: holders[stock.market].map((holder, i) => ({
        holder,
        share: shares[i] ?? Math.round(rest * 10_000) / 10_000,
      })),
    })
  }
  return quarters
}

const ratiosOf = (stock: Company, now: number) =>
  keyRatios(quoteAt(stock, now).price, financialYears(stock, marketDate(now, stock.market)))

const YEAR = 365 * 86_400_000

/** The key figures of every company in a market. */
export function ratiosAt(market: Market, now: number): CompanyRatios[] {
  const today = marketDate(now, market)
  // Counted from the last trading day, like the 52-week range
  const lastDay = latestSession(now, market).date
  const yearAgo = new Date(Date.parse(lastDay) - YEAR).toISOString().slice(0, 10)
  return stocks
    .filter((stock) => stock.market === market)
    .map((stock) => {
      const years = financialYears(stock, today)
      const { price } = quoteAt(stock, now)
      return {
        symbol: stock.symbol,
        ratios: keyRatios(price, years),
        yearChange: price / closeOn(stock, yearAgo) - 1,
        profitRises: profitRises(years),
      }
    })
}

/** Every dividend that no longer comes with the share, oldest first. */
export function dividendsAt(symbol: string, now: number): Dividend[] | undefined {
  const stock = stocks.find((item) => item.symbol === symbol)
  return stock && accounts(stock, marketDate(now, stock.market)).dividends
}

export function fundamentalsAt(symbol: string, now: number): Fundamentals | undefined {
  const stock = stocks.find((item) => item.symbol === symbol)
  if (!stock) return undefined
  const today = marketDate(now, stock.market)
  const peers = stocks.filter(
    ({ market, sector }) => market === stock.market && sector === stock.sector,
  )
  return {
    symbol,
    years: financialYears(stock, today),
    sector: sectorMedians(peers.map((peer) => ratiosOf(peer, now))),
    shareholding: shareholding(stock, today),
  }
}
