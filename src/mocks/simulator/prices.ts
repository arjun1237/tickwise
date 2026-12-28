import { isIntraday, minutesPerCandle, periodOf } from '@/lib/market/candles'
import {
  latestSession,
  marketDate,
  sessionOn,
  tradingDaysBetween,
  type Session,
} from '@/lib/market/sessions'
import type {
  Candle,
  EtfFacts,
  EtfProfile,
  IndexCompanies,
  Market,
  MarketDay,
  MarketYear,
  Quote,
  Timeframe,
} from '@/lib/schemas/market-data'

import {
  findBasket,
  findFund,
  findInstrument,
  followedIndex,
  type SimulatedInstrument,
} from '../fixtures'
import { seededRandom } from './random'

// Every price depends only on the stock and the time. Quotes, candles and the live stream
// therefore always agree, and a reload shows the same history.

const HISTORY_START = '2016-01-01'
/** The day each stock closes at its `basePrice`. Fixed, so history never shifts. */
const ANCHOR_DATE = '2026-12-01'
const MINUTE = 60_000
const YEAR = 365 * 86_400_000
/** A stock's price can change once per step. */
const STEP = 5_000

interface Day {
  previousClose: number
  open: number
  close: number
  volume: number
}

const round = (price: number, market: Market) => {
  const perUnit = market === 'IN' ? 20 : 100 // Smallest move: ₹0.05 or $0.01
  return Math.max(1, Math.round(price * perUnit)) / perUnit
}

const sessionDates = new Map<string, string[]>()
function datesUntil(date: string, market: Market) {
  const key = `${market}|${date}`
  let dates = sessionDates.get(key)
  if (!dates) {
    dates = tradingDaysBetween(HISTORY_START, date, market)
    sessionDates.set(key, dates)
  }
  return dates
}

/** Daily moves shared by a whole market, so stocks tend to rise and fall together. */
const marketMoves = new Map<string, number>()
function marketMove(market: Market, date: string) {
  const key = `${market}|${date}`
  let move = marketMoves.get(key)
  if (move === undefined) {
    move = seededRandom(key).normal() * 0.007
    marketMoves.set(key, move)
  }
  return move
}

const histories = new Map<string, { until: string; days: Map<string, Day> }>()

/**
 * Open, close and volume of every session up to a date. An index gets its prices from its
 * companies, and an ETF from what it follows.
 */
function history(stock: SimulatedInstrument, date: string): Map<string, Day> {
  const known = histories.get(stock.symbol)
  if (known && known.until >= date) return known.days

  // Always run to the anchor date at least, as prices are scaled to match it
  const until = date > ANCHOR_DATE ? date : ANCHOR_DATE
  const days =
    stock.type === 'index'
      ? indexDays(stock, until)
      : stock.type === 'etf'
        ? etfDays(stock, until)
        : tradedDays(stock, until)
  histories.set(stock.symbol, { until, days })
  return days
}

/** Shares that change hands on an ordinary day. */
const typicalVolumeOf = (stock: SimulatedInstrument, chance: number) =>
  (2e8 + chance * 2e9) / stock.basePrice

function tradedDays(stock: SimulatedInstrument, until: string) {
  const random = seededRandom(stock.symbol)
  // Rents and tolls change little, and most of what a trust earns is paid out, not added to its price
  const isTrust = stock.type === 'trust'
  const volatility = (0.007 + random.uniform() * 0.009) * (isTrust ? 0.7 : 1)
  const beta = (0.6 + random.uniform() * 0.8) * (isTrust ? 0.6 : 1)
  const drift = (0.0001 + random.uniform() * 0.0006) * (isTrust ? 0.4 : 1)
  const typicalVolume = typicalVolumeOf(stock, random.uniform())

  let level = 0
  let anchorLevel = 0
  const levels = datesUntil(until, stock.market).map((day) => {
    const previous = level
    const open = previous + random.normal() * volatility * 0.3
    level = previous + drift + beta * marketMove(stock.market, day) + random.normal() * volatility
    if (day === ANCHOR_DATE) anchorLevel = level
    const volume = Math.round(typicalVolume * Math.exp(random.normal() * 0.35))
    return { day, previous, open, close: level, volume }
  })

  const toPrice = (value: number) =>
    round(stock.basePrice * Math.exp(value - anchorLevel), stock.market)
  return new Map(
    levels.map(({ day, previous, open, close, volume }) => [
      day,
      { previousClose: toPrice(previous), open: toPrice(open), close: toPrice(close), volume },
    ]),
  )
}

/**
 * An index is worth what its companies are worth, so its moves can be traced back to them. The
 * companies that aren't covered are simulated as one block that follows the market closely.
 */
function indexDays(index: SimulatedInstrument, until: string) {
  const { members } = basketOf(index)
  const parts = members.map(({ stock, weight }) => ({
    days: history(stock, until),
    // How many index points one unit of the share price is worth. Never changes.
    points: (index.basePrice * weight) / stock.basePrice,
  }))
  const others = index.basePrice * (1 - members.reduce((sum, { weight }) => sum + weight, 0))

  const random = seededRandom(`${index.symbol}|others`)
  const drift = 0.0001 + random.uniform() * 0.0006
  let level = 0
  let anchorLevel = 0
  const levels = datesUntil(until, index.market).map((day) => {
    const previous = level
    const open = previous + random.normal() * 0.0006
    level = previous + drift + marketMove(index.market, day) + random.normal() * 0.002
    if (day === ANCHOR_DATE) anchorLevel = level
    return { day, previous, open, close: level }
  })

  const levelAt = (day: string, at: 'previousClose' | 'open' | 'close', other: number) =>
    round(
      parts.reduce(
        (sum, { days, points }) => sum + points * days.get(day)![at],
        others * Math.exp(other - anchorLevel),
      ),
      index.market,
    )
  return new Map(
    levels.map(({ day, previous, open, close }) => [
      day,
      {
        previousClose: levelAt(day, 'previousClose', previous),
        open: levelAt(day, 'open', open),
        close: levelAt(day, 'close', close),
        volume: 0, // Nobody trades an index itself
      },
    ]),
  )
}

/** The price of gold, which goes its own way. The same for every gold ETF. */
function goldDays(market: Market, until: string) {
  let level = 0
  return new Map(
    datesUntil(until, market).map((day) => {
      const random = seededRandom(`gold|${day}`)
      const previous = level
      const open = previous + random.normal() * 0.003
      level = previous + 0.0003 + random.normal() * 0.008
      return [
        day,
        { previousClose: Math.exp(previous), open: Math.exp(open), close: Math.exp(level) },
      ]
    }),
  )
}

/** An ETF moves like what it follows, and falls behind by its fee, a little every day. */
function etfDays(etf: SimulatedInstrument, until: string) {
  const index = followedIndex(etf)
  const source = index ? history(index, until) : goldDays(etf.market, until)
  const { yearlyFee } = findFund(etf.symbol)
  const perLevel = etf.basePrice / source.get(ANCHOR_DATE)!.close
  const afterFee = (date: string) =>
    (1 - yearlyFee) ** ((Date.parse(date) - Date.parse(ANCHOR_DATE)) / YEAR)

  const random = seededRandom(etf.symbol)
  const typicalVolume = typicalVolumeOf(etf, random.uniform())
  const dates = datesUntil(until, etf.market)
  return new Map(
    dates.map((day, i): [string, Day] => {
      const levels = source.get(day)!
      const toPrice = (level: number, date: string) =>
        round(level * perLevel * afterFee(date), etf.market)
      return [
        day,
        {
          previousClose: toPrice(levels.previousClose, dates[i - 1] ?? day),
          open: toPrice(levels.open, day),
          close: toPrice(levels.close, day),
          volume: Math.round(typicalVolume * Math.exp(random.normal() * 0.35)),
        },
      ]
    }),
  )
}

function basketOf(index: SimulatedInstrument) {
  const basket = findBasket(index.symbol)
  if (!basket) throw new Error(`No companies for ${index.symbol}`)
  return basket
}

interface Path {
  /** Price at the start of each minute, plus the close. */
  prices: number[]
  /** Shares traded before the start of each minute, plus the day's total. */
  volumes: number[]
}

/** What decides the ups and downs within a day, so that funds on the same index move together. */
const pathSeed = (stock: SimulatedInstrument) =>
  stock.type === 'etf' ? (followedIndex(stock)?.symbol ?? 'gold') : stock.symbol

/** The session minute by minute, starting at the day's open and ending at its close. */
function minutePath(stock: SimulatedInstrument, session: Session, day: Day): Path {
  const random = seededRandom(`${pathSeed(stock)}|${session.date}`)
  const minutes = Math.round((session.close - session.open) / MINUTE)

  // The ups and downs of many companies partly cancel out
  const restlessness = stock.type === 'index' || stock.type === 'etf' ? 0.00015 : 0.0006
  const wander = [0]
  const traded = [0]
  for (let i = 1; i <= minutes; i++) {
    wander.push(wander[i - 1]! + random.normal() * restlessness)
    // Trading is busiest near the open and the close
    const distance = Math.abs(i / minutes - 0.5) * 2
    traded.push(traded[i - 1]! + (0.4 + distance ** 2) * (0.5 + random.uniform()))
  }

  const start = Math.log(day.open)
  const slope = Math.log(day.close) - start - wander[minutes]!
  const prices = wander.map((value, i) =>
    round(Math.exp(start + value + (slope * i) / minutes), stock.market),
  )
  const volumes = traded.map((value) => Math.round((value / traded[minutes]!) * day.volume))
  return { prices, volumes }
}

// The live stream asks for the same session every second, so keep the last one per stock
const latestPaths = new Map<string, { date: string; path: Path }>()
function livePath(stock: SimulatedInstrument, session: Session, day: Day) {
  const known = latestPaths.get(stock.symbol)
  if (known?.date === session.date) return known.path
  const path = minutePath(stock, session, day)
  latestPaths.set(stock.symbol, { date: session.date, path })
  return path
}

function dayOf(stock: SimulatedInstrument, session: Session) {
  const day = history(stock, session.date).get(session.date)
  if (!day) throw new Error(`No simulated session on ${session.date}`)
  return day
}

/** Candles of `size` minutes for one session, stopping at `now`. */
function sessionCandles(
  stock: SimulatedInstrument,
  session: Session,
  path: Path,
  size: number,
  now: number,
): Candle[] {
  const { prices, volumes } = path
  const elapsed = Math.min(now, session.close) - session.open
  if (elapsed < 0) return []

  const minutes = prices.length - 1
  const minute = Math.min(Math.floor(elapsed / MINUTE), minutes)
  const candles: Candle[] = []
  for (let start = 0; start < minutes && start <= minute; start += size) {
    const end = Math.min(start + size, minutes, minute)
    const seen = prices.slice(start, end + 1)
    let volume = volumes[end]! - volumes[start]!

    // The minute in progress. Prices stay between its start and end, so highs and lows
    // seen live match the finished candle.
    if (minute < minutes && minute < start + size) {
      const from = prices[minute]!
      const to = prices[minute + 1]!
      const steps = Math.floor((elapsed - minute * MINUTE) / STEP)
      const random = seededRandom(`${pathSeed(stock)}|${session.open + minute * MINUTE}`)
      for (let i = 0; i < steps; i++) {
        seen.push(round(from + (to - from) * random.uniform(), stock.market))
      }
      const share = (steps * STEP) / MINUTE
      volume += Math.round((volumes[minute + 1]! - volumes[minute]!) * share)
    }

    candles.push({
      time: session.open + start * MINUTE,
      open: seen[0]!,
      high: Math.max(...seen),
      low: Math.min(...seen),
      close: seen.at(-1)!,
      volume,
    })
  }
  return candles
}

/** The whole session as one candle. */
function dayCandle(stock: SimulatedInstrument, session: Session, path: Path, now: number) {
  return sessionCandles(stock, session, path, path.prices.length, now)[0]
}

/** The closing price on a date, or on the last trading day before it. */
export function closeOn(stock: SimulatedInstrument, date: string) {
  const day = datesUntil(date, stock.market).at(-1)
  if (!day) throw new Error(`No simulated prices before ${date}`)
  return dayOf(stock, sessionOn(day, stock.market)).close
}

export function quoteAt(stock: SimulatedInstrument, now: number): Quote {
  const session = latestSession(now, stock.market)
  const day = dayOf(stock, session)
  const elapsed = Math.min(now, session.close) - session.open
  const candle = dayCandle(stock, session, livePath(stock, session, day), now)!
  return {
    symbol: stock.symbol,
    price: candle.close,
    previousClose: day.previousClose,
    open: candle.open,
    high: candle.high,
    low: candle.low,
    volume: candle.volume,
    time: session.open + Math.floor(elapsed / STEP) * STEP,
  }
}

/** The covered companies of an index, weighted at the last close before the latest session. */
export function indexCompaniesAt(
  index: SimulatedInstrument,
  now: number,
): IndexCompanies | undefined {
  return index.type === 'index' ? { symbol: index.symbol, ...weightsAt(index, now) } : undefined
}

function weightsAt(index: SimulatedInstrument, now: number) {
  const session = latestSession(now, index.market)
  const { companyCount, members } = basketOf(index)
  const growth = (item: SimulatedInstrument) => dayOf(item, session).previousClose / item.basePrice
  return {
    companyCount,
    weightsFrom: datesUntil(session.date, index.market).at(-2)!,
    companies: members
      .map(({ stock, weight }) => ({
        symbol: stock.symbol,
        // A company that rose more than the index counts for more now
        weight: Math.round((weight * growth(stock) * 10_000) / growth(index)) / 10_000,
      }))
      .sort((a, b) => b.weight - a.weight),
  }
}

/** What an ETF follows, holds and charges. It holds each company at its weight in the index. */
export function etfProfileAt(etf: SimulatedInstrument, now: number): EtfProfile | undefined {
  if (etf.type !== 'etf') return undefined
  const { fundHouse, tracks, yearlyFee, feeFrom, companyCount, gramsPerUnit } = findFund(etf.symbol)
  const index = followedIndex(etf)
  return {
    symbol: etf.symbol,
    fundHouse,
    tracks: {
      name: tracks.name,
      symbol: index && findInstrument(index.symbol) ? index.symbol : null,
    },
    yearlyFee,
    feeFrom,
    companies: index ? { ...weightsAt(index, now), ...(companyCount && { companyCount }) } : null,
    gold: gramsPerUnit === undefined ? null : { gramsPerUnit },
  }
}

/** The figures of an ETF to filter it by. */
export function etfFactsAt(etf: SimulatedInstrument, now: number): EtfFacts | undefined {
  const profile = etfProfileAt(etf, now)
  if (!profile) return undefined
  const { symbol, tracks, yearlyFee, companies, gold } = profile
  const facts = { symbol, tracks, yearlyFee }
  if (!companies) return { ...facts, holds: gold && 'gold', companies: null }
  const sectors = new Set(
    companies.companies.map((company) => {
      const stock = findInstrument(company.symbol)
      return stock?.type === 'stock' && stock.sector
    }),
  )
  return {
    ...facts,
    holds: sectors.size === 1 ? 'oneSector' : 'manySectors',
    companies: {
      companyCount: companies.companyCount,
      largestWeight: companies.companies[0]!.weight,
    },
  }
}

const DAY_STEP = 5

/** The latest session of all stocks of a market, every five minutes up to `now`. */
export function marketDayAt(stocks: SimulatedInstrument[], market: Market, now: number): MarketDay {
  const session = latestSession(now, market)
  const end = Math.min(now, session.close)
  const times: number[] = []
  for (let time = session.open; time < end; time += DAY_STEP * MINUTE) times.push(time)
  times.push(end)
  return {
    times,
    stocks: stocks.map((stock) => {
      const day = dayOf(stock, session)
      const path = livePath(stock, session, day)
      const candles = sessionCandles(stock, session, path, DAY_STEP, now)
      // Each candle closes where the next one starts
      const prices = [day.open, ...candles.map(({ close }) => close)].slice(0, times.length)
      return { symbol: stock.symbol, previousClose: day.previousClose, prices }
    }),
  }
}

/** Trading days that always reach back further than a year. */
const YEAR_DAYS = 265

/** Further than a price ever gets from both its open and its close within a day. */
const WANDER = 0.04

const pause = () => new Promise((resolve) => setTimeout(resolve))

async function calculateYear(
  stocks: SimulatedInstrument[],
  market: Market,
  { date, open: today }: Session,
) {
  const sessions = datesUntil(date, market)
    .slice(-YEAR_DAYS - 1, -1)
    .map((day) => sessionOn(day, market))
  const lastYear = sessions.filter(({ open }) => open > today - YEAR)

  const years: MarketYear['stocks'] = []
  for (const stock of stocks) {
    // This runs in the page, which would freeze if all stocks were done in one go
    await pause()
    const days = lastYear.map((session) => ({ session, day: dayOf(stock, session) }))
    // Each day starts at its open and ends at its close, so the range is at least this wide
    const ends = days.flatMap(({ day }) => [day.open, day.close])
    let low = Math.min(...ends)
    let high = Math.max(...ends)
    for (const { session, day } of days) {
      const canRise = Math.max(day.open, day.close) * (1 + WANDER) > high
      const canFall = Math.min(day.open, day.close) * (1 - WANDER) < low
      if (!canRise && !canFall) continue
      for (const price of minutePath(stock, session, day).prices) {
        if (price < low) low = price
        if (price > high) high = price
      }
    }
    const closes = sessions.map((session) => dayOf(stock, session).close)
    years.push({ symbol: stock.symbol, closes, low, high })
  }
  return { today, times: sessions.map(({ open }) => open), stocks: years }
}

// Only changes when a new session opens, so keep the last one per market and type
const latestYears = new Map<string, { today: number; year: Promise<MarketYear> }>()

/** The year before the latest session, for all instruments of one type in a market. */
export function marketYearAt(stocks: SimulatedInstrument[], market: Market, now: number) {
  const session = latestSession(now, market)
  const key = `${market}|${stocks[0]?.type}`
  const known = latestYears.get(key)
  if (known?.today === session.open) return known.year
  const year = calculateYear(stocks, market, session)
  latestYears.set(key, { today: session.open, year })
  return year
}

/** The last `limit` candles up to `now`, oldest first. The last one can still be forming. */
export function candlesUntil(
  stock: SimulatedInstrument,
  timeframe: Timeframe,
  limit: number,
  now: number,
): Candle[] {
  const dates = datesUntil(marketDate(now, stock.market), stock.market)

  const candles: Candle[] = []
  let period = ''
  // Newest first, so it can stop as soon as there are enough
  for (let i = dates.length - 1; i >= 0; i--) {
    const session = sessionOn(dates[i]!, stock.market)
    if (session.open > now) continue
    const path = minutePath(stock, session, dayOf(stock, session))

    if (isIntraday(timeframe)) {
      const size = minutesPerCandle[timeframe]
      candles.push(...sessionCandles(stock, session, path, size, now).reverse())
      if (candles.length >= limit) break
      continue
    }

    const candle = dayCandle(stock, session, path, now)!
    const candlePeriod = periodOf(session.date, timeframe)
    const later = candles.at(-1)
    if (later && candlePeriod === period) {
      later.time = candle.time
      later.open = candle.open
      later.high = Math.max(later.high, candle.high)
      later.low = Math.min(later.low, candle.low)
      later.volume += candle.volume
    } else {
      if (candles.length === limit) break
      period = candlePeriod
      candles.push(candle)
    }
  }
  return candles.slice(0, limit).reverse()
}
