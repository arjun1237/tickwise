import { macd, rsi } from '@/lib/indicators/momentum'
import { sma, type Closing } from '@/lib/indicators/trend'
import { dayChange } from '@/lib/market/overview'
import { startOf, type StockYear } from '@/lib/market/past-year'
import type { Etf, EtfFacts, MarketYear, Quote } from '@/lib/schemas/market-data'
import { valueAgainstSector, type Company } from '@/lib/valuation/peers'

import type { Measured, Values } from './filters'

/** Moves what depends on the price from the time the ratios were loaded to the live price. */
function atPrice(company: Company, price: number): Company {
  const value = company.stock.sharesOutstanding * price
  const moved = value / company.value
  const { priceToEarnings, dividendYield } = company.ratios
  return {
    ...company,
    value,
    ratios: {
      ...company.ratios,
      priceToEarnings: priceToEarnings === null ? null : priceToEarnings * moved,
      dividendYield: dividendYield === null ? null : dividendYield / moved,
    },
  }
}

/** How far the price is from the average of the last closes, today included. */
function fromAverage(closes: Closing[], days: number) {
  const average = sma(closes.slice(-days), days).at(-1) ?? null
  return average === null ? null : closes.at(-1)!.close / average - 1
}

function macdSide(closes: Closing[]) {
  const difference = macd(closes).histogram.at(-1) ?? null
  return difference === null ? null : Math.sign(difference)
}

interface History {
  quote: Quote
  /** The closes before today, oldest first */
  closes: number[]
  /** The lowest and highest price of the year before today */
  low: number
  high: number
}

type Times = Pick<MarketYear, 'today' | 'times'>

/** The figures about the price, which every type has. */
function priceValues({ quote, closes, high, low }: History, { today, times }: Times) {
  const { price } = quote
  const history = [...closes, price].map((close) => ({ close }))
  const since = (period: 'month' | 'year') => {
    const start = startOf(period, today, times)
    return start < 0 ? null : price / closes[start]! - 1
  }
  return {
    today: dayChange(quote),
    month: since('month'),
    year: since('year'),
    belowHigh: 1 - price / Math.max(high, quote.high),
    aboveLow: price / Math.min(low, quote.low) - 1,
    average50: fromAverage(history, 50),
    average200: fromAverage(history, 200),
    rsi: rsi(history).at(-1) ?? null,
    macd: macdSide(history),
  } satisfies Values
}

/**
 * Every figure that can be filtered, for all stocks of one market. Expects a single market, as
 * the P/E of the sector is taken from the same list.
 */
export function measureMarket(rows: StockYear[], companies: Company[], times: Times): Measured[] {
  const live = rows.flatMap((row) => {
    const company = companies.find(({ symbol }) => symbol === row.stock.symbol)
    return company ? [{ row, company: atPrice(company, row.quote.price) }] : []
  })
  const market = live.map(({ company }) => company)
  return live.map(({ row, company }) => {
    const { stock, quote } = row
    const { ratios, value, profitRises } = company
    const valuation = valueAgainstSector(company, market)
    return {
      instrument: stock,
      group: stock.sector,
      about: stock.sector,
      price: quote.price,
      values: {
        marketCap: value,
        priceToEarnings: ratios.priceToEarnings,
        sectorPremium: typeof valuation === 'string' ? null : valuation.premium,
        returnOnEquity: ratios.returnOnEquity,
        debtToEquity: ratios.debtToEquity,
        earningsGrowth: ratios.earningsGrowth,
        profitRises: profitRises.years === 0 ? null : profitRises.risen,
        dividendYield: ratios.dividendYield,
        ...priceValues(row, times),
      },
    }
  })
}

/** The same for all ETFs of one market. Leaves out those without details or history. */
export function measureEtfs(
  etfs: { etf: Etf; quote: Quote }[],
  facts: EtfFacts[],
  year: MarketYear,
): Measured[] {
  return etfs.flatMap(({ etf, quote }) => {
    const fund = facts.find(({ symbol }) => symbol === etf.symbol)
    const past = year.stocks.find(({ symbol }) => symbol === etf.symbol)
    if (!fund || !past) return []
    return [
      {
        instrument: etf,
        group: fund.holds,
        about: fund.tracks.name,
        price: quote.price,
        values: {
          yearlyFee: fund.yearlyFee,
          companyCount: fund.companies?.companyCount ?? null,
          largestWeight: fund.companies?.largestWeight ?? null,
          ...priceValues({ ...past, quote }, year),
        },
      },
    ]
  })
}
