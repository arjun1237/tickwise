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

const defaults = {
  type: 'candles',
  timeframe: '1D',
  indicators: ['ema20', 'ema50', 'rsi'],
} satisfies ChartSetup

/**
 * What a chart shows. Read from what this browser saved, which can be old or edited by hand,
 * so unknown values are replaced instead of rejected.
 */
export const chartSetupSchema = z
  .object({
    type: chartTypeSchema.catch(defaults.type),
    timeframe: timeframeSchema.catch(defaults.timeframe),
    indicators: z
      .array(z.unknown())
      .transform((saved) => indicatorSchema.options.filter((id) => saved.includes(id)))
      .catch(defaults.indicators),
  })
  .catch(defaults)

export type ChartType = z.infer<typeof chartTypeSchema>
export type IndicatorId = z.infer<typeof indicatorSchema>
export interface ChartSetup {
  type: ChartType
  timeframe: z.infer<typeof timeframeSchema>
  indicators: IndicatorId[]
}
