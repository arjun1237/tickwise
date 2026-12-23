import { expect, it } from 'vitest'

import { sessionOn } from '@/lib/market/sessions'

import { simulatedNow } from './clock'
import { defaultSimulation, parseSimulation, simulationControls } from './settings'

it('falls back to the defaults for damaged or outdated settings', () => {
  expect(parseSimulation(null)).toEqual(defaultSimulation)
  expect(parseSimulation('{oops')).toEqual(defaultSimulation)
  expect(parseSimulation('{"failureRate":7,"delay":[0,0]}')).toEqual({
    ...defaultSimulation,
    delay: [0, 0],
  })
})

it('reports mistakes made in the console', () => {
  expect(() => simulationControls.set({ failureRate: 7 })).toThrow()
  expect(() => simulationControls.set({ failRate: 1 } as object)).toThrow()
  expect(simulationControls.get()).toEqual(defaultSimulation)
})

it('replays the last session only while the market is closed', () => {
  const { open, close } = sessionOn('2026-12-23', 'IN')
  expect(simulatedNow('IN', open + 1000, 'replay')).toBe(open + 1000)
  expect(simulatedNow('IN', close + 1000, 'replay')).toBe(open + 1000)
  expect(simulatedNow('IN', close + 1000, 'market')).toBe(close + 1000)
})
