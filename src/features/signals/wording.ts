import type { TermId } from '@/lib/glossary'
import type { Horizon } from '@/lib/schemas/chart'

interface Wording {
  label: string
  candle: string
  hold: string
  /** Why a trade ended without reaching its stop-loss or target */
  timeUp: string
  terms: TermId[]
}

/** What a page is about, for sentences such as "on this stock". */
export type Noun = 'stock' | 'ETF' | 'REIT' | 'InvIT'

/** In step with `signalRules` in `lib/signals/rules.ts`. */
export const wording: Record<Horizon, Wording> = {
  day: {
    label: 'Day',
    candle: '5-minute candle',
    hold: 'Same day',
    timeUp: 'End of the day',
    terms: ['vwap'],
  },
  month: {
    label: 'Month',
    candle: 'day',
    hold: '15 days',
    timeUp: '15 days over',
    terms: ['ema'],
  },
  year: {
    label: 'Year',
    candle: 'week',
    hold: '52 weeks',
    timeUp: '52 weeks over',
    terms: ['ema', 'sma'],
  },
}
