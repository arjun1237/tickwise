import type { MarketDay, Sector, Stock } from '@/lib/schemas/market-data'

export type Way = 'up' | 'down' | 'flat'

export interface Chapter {
  /** Positions in the day's times. The opening chapter starts and ends at 0. */
  from: number
  to: number
  /** How far the whole market moved in this chapter */
  change: number
  way: Way
  /** The sector that did most to move it this way, and the company that did most in there */
  sector?: Sector
  leader?: { stock: Stock; change: number }
  /** The company that did most to move it the other way */
  against?: { stock: Stock; change: number }
}

export type Shape =
  'flat' | 'recovered' | 'gaveUp' | 'upNearHigh' | 'upOffHigh' | 'downNearLow' | 'downOffLow'

export interface DayStory {
  /** The market's move since the previous close, at each of the day's times */
  line: number[]
  /** The opening first, then the stretches between turning points */
  chapters: Chapter[]
  shape: Shape
}

/** A turn counts when it is this large, compared with the whole range of the day. */
const TURN = 0.2
/** Smaller moves of the whole market are noise. */
const SMALLEST_TURN = 0.001
const MOST_CHAPTERS = 5
/** A quiet stretch at the start or the end gets its own chapter from this share of the day. */
const LONG_STRETCH = 0.2

interface Member {
  stock: Stock
  /** Share of the value of all companies at the previous close */
  weight: number
  moves: number[]
}

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)

/** Splits the day where the market turned, and finds who moved it in between. */
export function tellDay(stocks: Stock[], { times, stocks: days }: MarketDay): DayStory {
  const known = days.flatMap(({ symbol, previousClose, prices }) => {
    const stock = stocks.find((candidate) => candidate.symbol === symbol)
    if (!stock) return []
    const moves = prices.map((price) => price / previousClose - 1)
    return [{ stock, value: stock.sharesOutstanding * previousClose, moves }]
  })
  const total = sum(known.map(({ value }) => value))
  const members = known.map(({ stock, value, moves }) => ({ stock, weight: value / total, moves }))
  const line = times.map((_, i) => sum(members.map(({ weight, moves }) => weight * moves[i]!)))

  const range = Math.max(...line) - Math.min(...line)
  let threshold = Math.max(range * TURN, SMALLEST_TURN)
  let turns = turningPoints(line, threshold)
  while (turns.length - 1 > MOST_CHAPTERS) {
    threshold *= 1.2
    turns = turningPoints(line, threshold)
  }

  const opening = describe(members, line, null, 0)
  const rest = turns.slice(1).map((to, i) => describe(members, line, turns[i]!, to))
  return { line, chapters: [opening, ...rest], shape: shapeOf(line) }
}

/** The first and last position, and those between where the line turned by the threshold. */
export function turningPoints(line: number[], threshold: number) {
  const end = line.length - 1
  if (end === 0) return [0]
  const long = end * LONG_STRETCH
  const turns = [0]
  let way = 0
  let [low, high, extreme] = [0, 0, 0]
  line.forEach((value, i) => {
    if (way === 0) {
      // Of equal values the last one, so that a flat start ends where the move begins
      if (value <= line[low]!) low = i
      if (value >= line[high]!) high = i
      if (line[high]! - line[low]! < threshold) return
      // The later of the two ends the first clear move, and the earlier one starts it
      way = high > low ? 1 : -1
      const start = Math.min(low, high)
      if (start >= long) turns.push(start)
      extreme = i
    } else if (way * (value - line[extreme]!) > 0) {
      extreme = i
    } else if (way * (line[extreme]! - value) >= threshold) {
      turns.push(extreme)
      way = -way
      extreme = i
    }
  })
  if (way !== 0 && end - extreme >= long) turns.push(extreme)
  turns.push(end)
  return turns
}

/** `from` is null for the opening, which is measured from the previous close. */
function describe(members: Member[], line: number[], from: number | null, to: number): Chapter {
  const since = (values: number[]) => values[to]! - (from === null ? 0 : values[from]!)
  const change = since(line)
  const way = Math.abs(change) < SMALLEST_TURN ? 'flat' : change > 0 ? 'up' : 'down'
  const chapter = { from: from ?? to, to, change, way } as const
  if (way === 'flat') return chapter

  const sign = way === 'up' ? 1 : -1
  const pushes = members
    .map(({ stock, weight, moves }) => ({
      stock,
      push: sign * weight * since(moves),
      // The move of the stock itself in this time, which its price at the start decides
      change: (1 + moves[to]!) / (from === null ? 1 : 1 + moves[from]!) - 1,
    }))
    .sort((a, b) => b.push - a.push)

  const sectorPush = (sector: Sector) =>
    sum(pushes.filter(({ stock }) => stock.sector === sector).map(({ push }) => push))
  const sector = [...new Set(pushes.map(({ stock }) => stock.sector))].reduce((best, next) =>
    sectorPush(next) > sectorPush(best) ? next : best,
  )
  const leader = pushes.find(({ stock }) => stock.sector === sector)!
  const last = pushes.at(-1)!
  const pick = ({ stock, change: move }: typeof last) => ({ stock, change: move })
  return {
    ...chapter,
    sector,
    leader: pick(leader),
    // Only when it made a difference
    against: last.push < -SMALLEST_TURN / 10 ? pick(last) : undefined,
  }
}

function shapeOf(line: number[]): Shape {
  const now = line.at(-1)!
  const high = Math.max(...line)
  const low = Math.min(...line)
  if (Math.abs(now) < SMALLEST_TURN) return 'flat'
  if (now > 0) {
    if (low <= -SMALLEST_TURN) return 'recovered'
    return now >= high * 0.7 ? 'upNearHigh' : 'upOffHigh'
  }
  if (high >= SMALLEST_TURN) return 'gaveUp'
  return now <= low * 0.7 ? 'downNearLow' : 'downOffLow'
}

/** The scale never shows more than this, so one extreme stock doesn't squeeze the others. */
const WIDEST_SCALE = 0.05

/** The move at both ends of a scale that suits these moves: from 1% to 5%, in half steps. */
export function moveLimit(moves: number[]) {
  const largest = Math.max(...moves.map(Math.abs))
  return Math.min(Math.max(Math.ceil(largest * 200) / 200, 0.01), WIDEST_SCALE)
}
