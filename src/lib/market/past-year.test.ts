import { describe, expect, it } from 'vitest'

import {
  describeTrend,
  groupChanges,
  nearEdge,
  startOf,
  unusualMove,
  withYear,
  type StockYear,
} from './past-year'

const DAY = 86_400_000
/** Up and down by about 1%, so the usual move is 1%. Ends at 100. */
const calm: number[] = Array.from({ length: 121 }, (_, i) => (i % 2 ? 101 : 100))
const timesOf = (closes: number[]) => closes.map((_, i) => i * DAY)

const stockYear = (
  price: number,
  {
    closes = calm,
    name = 'A',
    shares = 1,
    ...extra
  }: Record<string, unknown> & {
    closes?: number[]
    name?: string
    shares?: number
    high?: number
    low?: number
  } = {},
): StockYear => ({
  stock: {
    type: 'stock',
    symbol: `NSE:${name}`,
    name,
    market: 'IN',
    sector: 'Energy',
    sharesOutstanding: shares,
  },
  quote: {
    symbol: `NSE:${name}`,
    price,
    previousClose: closes.at(-1)!,
    open: price,
    high: price,
    low: price,
    volume: 1,
    time: closes.length * DAY,
  },
  closes,
  low: 50,
  high: 200,
  ...extra,
})

describe('unusualMove', () => {
  const check = (price: number, closes = calm) =>
    unusualMove(stockYear(price, { closes }), timesOf(closes))

  it('ignores a move that is usual for the stock', () => {
    expect(check(101.5)).toBeNull()
    expect(check(98.5)).toBeNull()
  })

  it('finds a rare one, with nothing as big in the history', () => {
    expect(check(103)).toMatchObject({ way: 'up', daysSince: null })
    expect(check(97)).toMatchObject({ way: 'down', daysSince: null })
    expect(check(103)!.strength).toBeCloseTo(3, 1)
  })

  it('looks for the last move as big in the same direction only', () => {
    // A jump of 5% that ends 80 days before today, and the fall back a day later
    const closes = calm.map((close, i) => (i === 41 ? 106 : close))
    expect(check(104, closes)?.daysSince).toBe(80)
    expect(check(96, closes)?.daysSince).toBe(79)
    expect(check(107, closes)?.daysSince).toBeNull()
  })

  it('says nothing with a short history', () => {
    expect(check(150, [100, 101, 100])).toBeNull()
  })
})

describe('startOf', () => {
  it('takes the last close at least that long ago', () => {
    const times = [0, 1, 4, 5, 6].map((day) => day * DAY)
    expect(startOf('week', 11 * DAY, times)).toBe(2)
    expect(startOf('week', 10 * DAY, times)).toBe(1)
    expect(startOf('month', 11 * DAY, times)).toBe(-1)
  })

  it('is not put off by the clocks changing', () => {
    expect(startOf('week', 7 * DAY, [0, 3_600_000])).toBe(1)
  })
})

describe('groupChanges', () => {
  it('weighs companies by value and leaves out periods without history', () => {
    const closes = [...Array<number>(20).fill(100), 110]
    const rows = [
      stockYear(121, { closes, shares: 3 }),
      stockYear(110, { closes, shares: 1, name: 'B' }),
    ]
    const changes = groupChanges(rows, { today: 21 * DAY, times: timesOf(closes), stocks: [] })
    expect(changes.today).toBeCloseTo(0.075)
    expect(changes.week).toBeCloseTo(0.1825)
    expect([changes.month, changes.year]).toEqual([null, null])
  })
})

describe('describeTrend', () => {
  it.each([
    [0.05, 0.2, 'Up over the month and the year'],
    [-0.05, 0.2, 'Up over the year, but down in the last month'],
    [0.05, -0.2, 'Down over the year, but up in the last month'],
    [0.001, 0.2, 'Up over the year, but little changed in the last month'],
    [0.05, 0.01, 'Little changed over the year, and up in the last month'],
    [0, 0, 'Little changed over the month and the year'],
  ])('month %d, year %d', (month, year, text) => {
    expect(describeTrend({ month, year })).toBe(text)
  })

  it('needs both', () => {
    expect(describeTrend({ month: 0.1, year: null })).toBeNull()
  })
})

describe('nearEdge', () => {
  const names = (rows: StockYear[]) => rows.map(({ stock }) => stock.name)

  it('lists stocks within 2%, the closest first', () => {
    const rows = [
      stockYear(98.5, { name: 'NEAR', high: 100 }),
      stockYear(99.5, { name: 'NEARER', high: 100 }),
      stockYear(97, { name: 'FAR', high: 100 }),
      stockYear(101, { name: 'LOW', low: 100 }),
    ]
    expect(names(nearEdge(rows, 'high'))).toEqual(['NEARER', 'NEAR'])
    expect(names(nearEdge(rows, 'low'))).toEqual(['LOW'])
  })

  it('knows an edge that was set today, also when the price has moved back', () => {
    const row = stockYear(104, { high: 100 })
    row.quote.high = 105
    const [found] = nearEdge([row], 'high')
    expect(found).toMatchObject({ isNew: true })
    expect(found!.distance).toBeCloseTo(1 / 105)
  })
})

it('leaves out stocks without history', () => {
  const { stock, quote } = stockYear(100)
  const stocks = [{ symbol: 'NSE:A', closes: [1], low: 1, high: 2 }]
  const other = { stock: { ...stock, symbol: 'NSE:B' }, quote }
  const rows = withYear([{ stock, quote }, other], { today: 0, times: [0], stocks })
  expect(rows).toHaveLength(1)
  expect(rows[0]).toMatchObject({ closes: [1], low: 1, high: 2 })
})
