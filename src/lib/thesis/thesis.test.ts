import { expect, it } from 'vitest'

import { editThesis, startThesis } from './thesis'

const thesis = startThesis(
  { symbol: 'NSE:TCS', type: 'stock' },
  {
    view: 'own',
    reason: 'Steady',
    conditions: [
      { kind: 'returnOnEquity', limit: 0.15 },
      { kind: 'fall', limit: 0.2 },
    ],
  },
  100,
  1000,
)

it('checks every condition from the start', () => {
  expect(thesis.conditions.map(({ since }) => since)).toEqual([1000, 1000])
  expect(thesis.changes).toEqual([])
})

it('notes what an edit changed and keeps the history of the rest', () => {
  const seen = { ...thesis, conditions: thesis.conditions.map((item) => ({ ...item, seen: 5 })) }
  const edited = editThesis(
    seen,
    {
      view: 'want',
      reason: 'Cheap',
      conditions: [
        { kind: 'fall', limit: 0.2 },
        { kind: 'returnOnEquity', limit: 0.1 },
        { kind: 'trend', limit: 0 },
      ],
    },
    ['returnOnEquity'],
    2000,
  )
  expect(edited).toMatchObject({ view: 'want', reason: 'Cheap', startedAt: 1000, price: 100 })
  expect(edited.conditions).toEqual([
    { kind: 'fall', limit: 0.2, since: 1000, seen: 5 },
    { kind: 'returnOnEquity', limit: 0.1, since: 2000 },
    { kind: 'trend', limit: 0, since: 2000 },
  ])
  expect(edited.changes).toEqual([
    { at: 2000, kind: 'reason', before: 'Steady' },
    { at: 2000, kind: 'returnOnEquity', from: 0.15, to: 0.1, wasBroken: true },
    { at: 2000, kind: 'trend', from: null, to: 0, wasBroken: false },
  ])
})

it('notes a removed condition, and nothing for an edit without changes', () => {
  const { view, reason, conditions } = thesis
  expect(editThesis(thesis, { view, reason, conditions }, [], 2000)).toEqual(thesis)
  expect(
    editThesis(thesis, { view, reason, conditions: conditions.slice(1) }, [], 2000).changes,
  ).toEqual([{ at: 2000, kind: 'returnOnEquity', from: 0.15, to: null, wasBroken: false }])
})
