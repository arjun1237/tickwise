import type { Span } from './round'

/** How sure somebody can say they are. Half is a pure guess. */
export const sureLevels = [0.5, 0.6, 0.75, 0.9] as const
export type Sureness = (typeof sureLevels)[number]

export type Direction = 'higher' | 'lower'

export interface Call {
  symbol: string
  /** The candle on which the call was made */
  time: number
  span: Span
  direction: Direction
  sureness: Sureness
  /** What the price then did, as a ratio */
  change: number
}

/** A price that ends exactly where it started counts as lower. */
export const isRight = ({ direction, change }: Pick<Call, 'direction' | 'change'>) =>
  change > 0 === (direction === 'higher')

/**
 * Points for a call: 100 minus 400 times the squared error (a Brier score). Over many calls,
 * saying how sure you really are earns the most, so bluffing doesn't pay. A pure guess earns 0.
 */
export const pointsFor = (sureness: Sureness, right: boolean) =>
  Math.round(100 - 400 * (right ? 1 - sureness : sureness) ** 2)

export const pointsOf = (call: Call) => pointsFor(call.sureness, isRight(call))

/** With fewer calls than this that aren't pure guesses, luck decides too much. */
export const MIN_CALLS = 20
/** 95 of 100 honest forecasters stay within this many standard deviations. */
const Z = 1.96

export interface Score {
  count: number
  points: number
  right: number
  /** How many would have been right by always saying "higher" on the same charts */
  alwaysHigher: number
  levels: { sureness: Sureness; count: number; right: number }[]
  /** Calls that count for the verdict: all but the pure guesses */
  judged: number
  /** Whether the calls came true less or more often than claimed, beyond what luck explains */
  verdict: 'too-few' | 'too-sure' | 'fair' | 'too-careful'
}

const countRight = (calls: Call[]) => calls.filter(isRight).length

function judge(calls: Call[]): Score['verdict'] {
  if (calls.length < MIN_CALLS) return 'too-few'
  const expected = calls.reduce((sum, { sureness }) => sum + sureness, 0)
  const variance = calls.reduce((sum, { sureness }) => sum + sureness * (1 - sureness), 0)
  const distance = (countRight(calls) - expected) / Math.sqrt(variance)
  if (distance < -Z) return 'too-sure'
  return distance > Z ? 'too-careful' : 'fair'
}

export function scoreCalls(calls: Call[]): Score {
  const claims = calls.filter(({ sureness }) => sureness > 0.5)
  return {
    count: calls.length,
    points: calls.reduce((sum, call) => sum + pointsOf(call), 0),
    right: countRight(calls),
    alwaysHigher: calls.filter(({ change }) => change > 0).length,
    levels: sureLevels.map((sureness) => {
      const same = calls.filter((call) => call.sureness === sureness)
      return { sureness, count: same.length, right: countRight(same) }
    }),
    judged: claims.length,
    verdict: judge(claims),
  }
}
