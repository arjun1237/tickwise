import { marketDate } from '@/lib/market/sessions'
import type { TrustFacts, TrustPayout, TrustProfile } from '@/lib/schemas/market-data'

import { findTrust, type SimulatedInstrument } from '../fixtures'
import { tradingDayFrom } from './fundamentals'
import { seededRandom } from './random'

/** The year in which a trust pays its yield on the `basePrice`. */
const ANCHOR_YEAR = 2026

const roundTo = (digits: number, amount: number) => Number(amount.toFixed(digits))

type Mix = ReturnType<typeof findTrust>['mix']

/** Splits an amount. The last part is what the others leave, so they always add up. */
function split(amount: number, mix: Mix, seed: string): NonNullable<TrustPayout['parts']> {
  const { ownMoney = 0, ...earned } = mix
  // Varies the most around half, and not at all for none or everything
  const wobble = seededRandom(seed).normal() * 0.15 * ownMoney * (1 - ownMoney)
  const own = Math.min(Math.max(ownMoney + wobble, 0), 1)
  const scale = ownMoney < 1 ? (1 - own) / (1 - ownMoney) : 0
  const shares = [
    ...Object.entries(earned).map(([kind, share]) => ({ kind, share: share * scale })),
    { kind: 'ownMoney', share: own },
  ].filter(({ share }) => share > 0) as { kind: keyof Mix; share: number }[]
  const parts = shares.map(({ kind, share }) => ({ kind, amount: roundTo(4, amount * share) }))
  const others = parts.slice(0, -1).reduce((sum, part) => sum + part.amount, 0)
  parts[parts.length - 1]!.amount = roundTo(4, amount - others)
  return parts
}

/**
 * Every payout up to today, oldest first. Indian trusts say what each one is made of when they
 * announce it. US ones do so for a whole year, in the January after it.
 */
function payoutsUntil({ symbol, market, basePrice }: SimulatedInstrument, today: string) {
  const { firstPayout, months, payoutYield, mix } = findTrust(symbol)
  const random = seededRandom(`${symbol}|payouts`)
  const day = 3 + Math.floor(random.uniform() * 13)
  const growth = 0.01 + random.uniform() * 0.05
  const payouts: TrustPayout[] = []
  for (let year = Number(firstPayout.slice(0, 4)); year <= Number(today.slice(0, 4)); year++) {
    const strength = Math.exp(seededRandom(`${symbol}|payouts|${year}`).normal() * 0.03)
    const usual =
      (basePrice * payoutYield * (1 + growth) ** (year - ANCHOR_YEAR) * strength) / months.length
    const isSplitKnown = market === 'IN' || today >= `${year + 1}-01-31`
    for (const month of months) {
      const from = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
      if (from < firstPayout) continue
      const exDate = tradingDayFrom(from, market)
      if (exDate > today) break
      // Rents come in evenly, but Indian trusts pay out what a quarter really brought
      const wobble = market === 'IN' ? seededRandom(`${symbol}|${from}`).normal() * 0.03 : 0
      const amount = Math.max(0.01, roundTo(2, usual * Math.exp(wobble)))
      const seed = `${symbol}|split|${market === 'IN' ? from : year}`
      payouts.push({ exDate, amount, parts: isSplitKnown ? split(amount, mix, seed) : null })
    }
  }
  return payouts
}

/** What a REIT or an InvIT owns and has paid out, or undefined for anything else. */
export function trustProfileAt(trust: SimulatedInstrument, now: number): TrustProfile | undefined {
  if (trust.type !== 'trust') return undefined
  const { owns, description, occupancy, months } = findTrust(trust.symbol)
  return {
    symbol: trust.symbol,
    owns,
    description,
    occupancy,
    payoutsPerYear: months.length,
    payouts: payoutsUntil(trust, marketDate(now, trust.market)),
  }
}

/** The figures of a REIT or an InvIT to filter it by. */
export function trustFactsAt(trust: SimulatedInstrument, now: number): TrustFacts | undefined {
  const profile = trustProfileAt(trust, now)
  if (!profile) return undefined
  const { symbol, owns, payoutsPerYear, payouts } = profile
  const from = `${Number(marketDate(now, trust.market).slice(0, 4)) - 2}-01-01`
  return { symbol, owns, payoutsPerYear, payouts: payouts.filter(({ exDate }) => exDate >= from) }
}
