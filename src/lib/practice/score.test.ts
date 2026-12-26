import { describe, expect, it } from 'vitest'

import { isRight, pointsFor, scoreCalls, sureLevels, type Call, type Sureness } from './score'

const call = (sureness: Sureness, right: boolean): Call => ({
  symbol: 'NSE:TCS',
  time: 0,
  span: 'month',
  direction: 'higher',
  sureness,
  change: right ? 0.1 : -0.1,
})

const calls = (sureness: Sureness, right: number, wrong: number) => [
  ...Array.from({ length: right }, () => call(sureness, true)),
  ...Array.from({ length: wrong }, () => call(sureness, false)),
]

it('knows which calls were right', () => {
  expect(isRight({ direction: 'higher', change: 0.01 })).toBe(true)
  expect(isRight({ direction: 'higher', change: -0.01 })).toBe(false)
  expect(isRight({ direction: 'lower', change: -0.01 })).toBe(true)
  expect(isRight({ direction: 'lower', change: 0 })).toBe(true)
  expect(isRight({ direction: 'higher', change: 0 })).toBe(false)
})

describe('pointsFor', () => {
  it('gives nothing for a guess, and takes more for a wrong call than it gives for a right one', () => {
    expect(sureLevels.map((level) => [pointsFor(level, true), pointsFor(level, false)])).toEqual([
      [0, 0],
      [36, -44],
      [75, -125],
      [96, -224],
    ])
  })

  it.each(sureLevels)('pays the most for being honest at %d', (chance) => {
    const expected = sureLevels.map(
      (said) => chance * pointsFor(said, true) + (1 - chance) * pointsFor(said, false),
    )
    expect(Math.max(...expected)).toBe(expected[sureLevels.indexOf(chance)])
  })
})

describe('scoreCalls', () => {
  it('adds up the calls', () => {
    const score = scoreCalls([
      ...calls(0.75, 2, 1),
      { ...call(0.6, false), direction: 'lower' }, // Right, as the price fell
    ])
    expect(score).toMatchObject({ count: 4, points: 61, right: 3, alwaysHigher: 2, judged: 4 })
    expect(score.levels[2]).toEqual({ sureness: 0.75, count: 3, right: 2 })
  })

  it('gives no verdict on few calls, and leaves guesses out', () => {
    expect(scoreCalls([]).verdict).toBe('too-few')
    expect(scoreCalls([...calls(0.9, 0, 19), ...calls(0.5, 10, 10)])).toMatchObject({
      judged: 19,
      verdict: 'too-few',
    })
  })

  it('compares what was claimed with what came true', () => {
    expect(scoreCalls(calls(0.9, 14, 6)).verdict).toBe('too-sure')
    expect(scoreCalls(calls(0.9, 17, 3)).verdict).toBe('fair')
    expect(scoreCalls(calls(0.6, 18, 2)).verdict).toBe('too-careful')
  })
})
