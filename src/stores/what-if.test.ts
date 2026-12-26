import { expect, it } from 'vitest'

import { parseWhatIf, whatIfStart } from './what-if'

it('keeps what the user chose', () => {
  const saved = { wanted: { IN: 0.15, US: 0.08 }, span: 5 }
  expect(parseWhatIf(saved)).toEqual(saved)
})

it('replaces what it cannot read', () => {
  expect(parseWhatIf(undefined)).toEqual(whatIfStart)
  expect(parseWhatIf({ wanted: { IN: 9, US: 0.08 }, span: 7 })).toEqual({
    wanted: { IN: whatIfStart.wanted.IN, US: 0.08 },
    span: whatIfStart.span,
  })
})
