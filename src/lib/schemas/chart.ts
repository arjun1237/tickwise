import { z } from 'zod'

import { timeframeSchema } from './market-data'

export const chartTypeSchema = z.enum(['candles', 'line', 'heikin-ashi'])

/** In the order they are listed and drawn. */
export const indicatorSchema = z.enum([
  'ema20',
  'ema50',
  'sma200',
  'bollinger',
  'vwap',
  'supertrend',
  'rsi',
  'macd',
  'atr',
])

/** How long the user plans to hold a stock, from shortest to longest. */
export const horizonSchema = z.enum(['day', 'month', 'year'])

/** What the chart shows for each horizon until the user changes it. */
export const defaultSetups = {
  day: { type: 'candles', timeframe: '5m', indicators: ['ema20', 'vwap', 'rsi'] },
  month: { type: 'candles', timeframe: '1D', indicators: ['ema20', 'ema50', 'rsi'] },
  year: { type: 'candles', timeframe: '1W', indicators: ['ema50', 'sma200', 'rsi'] },
} satisfies Record<Horizon, ChartSetup>

const setupSchema = (defaults: ChartSetup) =>
  z
    .object({
      type: chartTypeSchema.catch(defaults.type),
      timeframe: timeframeSchema.catch(defaults.timeframe),
      indicators: z
        .array(z.unknown())
        .transform((saved) => indicatorSchema.options.filter((id) => saved.includes(id)))
        .catch(defaults.indicators),
    })
    .catch(defaults)

/**
 * What a chart shows. Read from what this browser saved, which can be old or edited by hand,
 * so unknown values are replaced instead of rejected.
 */
export const chartSetupSchema = setupSchema(defaultSetups.month)

/** The chosen horizon, and what the chart shows for each. Read as forgivingly as a setup. */
export function parseHorizons(saved: unknown): Horizons {
  const { horizon, setups, setup } = (saved ?? {}) as Record<string, unknown>
  const { day, month, year } = (setups ?? {}) as Record<string, unknown>
  return {
    horizon: horizonSchema.catch('month').parse(horizon),
    setups: {
      day: setupSchema(defaultSetups.day).parse(day),
      // Before there were horizons, one setup was saved
      month: setupSchema(defaultSetups.month).parse(month ?? setup),
      year: setupSchema(defaultSetups.year).parse(year),
    },
  }
}

/** Whether two setups show the same chart. */
export const isSameSetup = (a: ChartSetup, b: ChartSetup) =>
  a.type === b.type && a.timeframe === b.timeframe && a.indicators.join() === b.indicators.join()

export type Horizon = z.infer<typeof horizonSchema>
export interface Horizons {
  horizon: Horizon
  setups: Record<Horizon, ChartSetup>
}
export type ChartType = z.infer<typeof chartTypeSchema>
export type IndicatorId = z.infer<typeof indicatorSchema>
export interface ChartSetup {
  type: ChartType
  timeframe: z.infer<typeof timeframeSchema>
  indicators: IndicatorId[]
}
