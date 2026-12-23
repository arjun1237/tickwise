import { expect, it } from 'vitest'

import { describeMarket } from './clock'

it.each([
  ['open', 'IN', '2026-12-24T05:00:00Z', 'NSE open', 'closes 15:30 IST'],
  ['opening later today', 'US', '2026-12-23T12:00:00Z', 'NYSE closed', 'opens 09:30 ET'],
  ['opening another day', 'IN', '2026-12-24T12:00:00Z', 'NSE closed', 'opens Mon 09:15 IST'],
  ['closing early', 'US', '2026-12-24T15:00:00Z', 'NYSE open', 'closes 13:00 ET'],
  ['on a holiday', 'IN', '2026-12-25T05:00:00Z', 'NSE closed', 'opens Mon 09:15 IST', 'Christmas'],
  // Already Friday in India, still Thursday in New York
  ['in its own time zone', 'US', '2026-12-18T02:00:00Z', 'NYSE closed', 'opens Fri 09:30 ET'],
] as const)('%s', (_, market, now, status, next, holiday?: string) => {
  expect(describeMarket(Date.parse(now), market)).toMatchObject({ status, next, holiday })
})
