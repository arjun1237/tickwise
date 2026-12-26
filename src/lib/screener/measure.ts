import { macd, rsi } from '@/lib/indicators/momentum'
import { sma, type Closing } from '@/lib/indicators/trend'
import { dayChange } from '@/lib/market/overview'
import { startOf, type StockYear } from '@/lib/market/past-year'
import type { MarketYear } from '@/lib/schemas/market-data'
import { valueAgainstSector, type Company } from '@/lib/valuation/peers'

import type { Measured } from './filters'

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

/**
 * Every figure that can be filtered, for all stocks of one market. Expects a single market, as
 * the P/E of the sector is taken from the same list.
 */
export function measureMarket(
  rows: StockYear[],
  companies: Company[],
  { today, times }: Pick<MarketYear, 'today' | 'times'>,
): Measured[] {
  const [month, year] = [startOf('month', today, times), startOf('year', today, times)]
  const live = rows.flatMap((row) => {
    const company = companies.find(({ symbol }) => symbol === row.stock.symbol)
    return company ? [{ row, company: atPrice(company, row.quote.price) }] : []
  })
  const market = live.map(({ company }) => company)
  return live.map(({ row: { stock, quote, closes, high, low }, company }) => {
    const { price } = quote
    const { ratios, value, profitRises } = company
    const history = [...closes, price].map((close) => ({ close }))
    const since = (start: number) => (start < 0 ? null : price / closes[start]! - 1)
    const valuation = valueAgainstSector(company, market)
    return {
      stock,
      price,
      values: {
        marketCap: value,
        priceToEarnings: ratios.priceToEarnings,
        sectorPremium: typeof valuation === 'string' ? null : valuation.premium,
        returnOnEquity: ratios.returnOnEquity,
        debtToEquity: ratios.debtToEquity,
        earningsGrowth: ratios.earningsGrowth,
        profitRises: profitRises.years === 0 ? null : profitRises.risen,
        dividendYield: ratios.dividendYield,
        today: dayChange(quote),
        month: since(month),
        year: since(year),
        belowHigh: 1 - price / Math.max(high, quote.high),
        aboveLow: price / Math.min(low, quote.low) - 1,
        average50: fromAverage(history, 50),
        average200: fromAverage(history, 200),
        rsi: rsi(history).at(-1) ?? null,
        macd: macdSide(history),
      },
    }
  })
}
