import { indicators } from '@/lib/indicators/catalogue'
import { formatPercent, formatRatio, formatShare } from '@/lib/format/numbers'
import type { Reading } from '@/lib/indicators/readings'
import { isIntraday, minutesPerCandle } from '@/lib/market/candles'
import type { IndicatorId } from '@/lib/schemas/chart'
import type { Timeframe } from '@/lib/schemas/market-data'

export interface Words {
  /** What the indicator says, in one line */
  says: string
  /** The figures behind it */
  figures: string
}

/** Longer runs than this are rounded, as the loaded history ends somewhere. */
const LONG_RUN = 100

const units = { '1D': 'trading day', '1W': 'week', '1M': 'month' } as const

/** A number of candles as time, such as "3 weeks" or "45 minutes of trading". */
function lengthOf(candles: number, timeframe: Timeframe): string {
  const plural = (count: number, unit: string) => `${count} ${unit}${count === 1 ? '' : 's'}`
  if (candles > LONG_RUN) return `more than ${lengthOf(LONG_RUN, timeframe)}`
  if (!isIntraday(timeframe)) return plural(candles, units[timeframe])
  const minutes = candles * minutesPerCandle[timeframe]
  return minutes < 120
    ? `${plural(minutes, 'minute')} of trading`
    : `about ${plural(Math.round(minutes / 60), 'hour')} of trading`
}

const rsiWords = {
  overbought: 'Risen fast',
  strong: 'More rises than falls',
  even: 'Rises and falls in balance',
  weak: 'More falls than rises',
  oversold: 'Fallen fast',
} as const

const paces = { calm: 'smaller', usual: 'about as big', wild: 'bigger' } as const

/** Puts a reading into words. */
export function putInWords(id: IndicatorId, reading: Reading, timeframe: Timeframe): Words {
  switch (reading.kind) {
    case 'average': {
      const { side, distance, candles } = reading
      const { name } = indicators[id]
      const run = lengthOf(candles, timeframe)
      const figures = `${formatPercent(distance)} from the line`
      if (side === 'near') return { says: `Price is close to ${name}`, figures }
      return { says: `Price ${side} ${name} for ${run}`, figures }
    }
    case 'supertrend': {
      const { way, candles, distance } = reading
      return {
        says: `${way === 'up' ? 'Uptrend' : 'Downtrend'} for ${lengthOf(candles, timeframe)}`,
        figures: `${formatPercent(distance)} from the line`,
      }
    }
    case 'rsi':
      return { says: rsiWords[reading.level], figures: `${formatRatio(reading.value)} of 100` }
    case 'macd': {
      const { value, signal } = reading
      const isRising = value > signal
      const says =
        value > 0
          ? isRising
            ? 'Rising, and gaining speed'
            : 'Rising, but losing speed'
          : isRising
            ? 'Falling, but losing speed'
            : 'Falling, and gaining speed'
      return {
        says,
        figures: `Line ${isRising ? 'above' : 'below'} signal, ${value > 0 ? 'above' : 'below'} zero`,
      }
    }
    case 'bollinger': {
      const { place, pace } = reading
      return {
        says: place === 'inside' ? 'Price inside its usual band' : `Price ${place} its usual band`,
        figures: `Band ${{ calm: 'narrower than', usual: 'as wide as', wild: 'wider than' }[pace]} usual`,
      }
    }
    case 'atr': {
      const { share, pace } = reading
      return {
        says: `Moves are ${paces[pace]} ${pace === 'usual' ? 'as' : 'than'} usual`,
        figures: `${formatShare(share)} per candle`,
      }
    }
  }
}
