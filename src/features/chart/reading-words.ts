import { indicators } from '@/lib/indicators/catalogue'
import { formatPercent, formatRatio, formatShare } from '@/lib/format/numbers'
import type { Reading } from '@/lib/indicators/readings'
import { isIntraday, minutesPerCandle } from '@/lib/market/candles'
import type { IndicatorId } from '@/lib/schemas/chart'
import type { Timeframe } from '@/lib/schemas/market-data'

export interface Words {
  /** What the indicator says, in one line */
  says: string
  /** What that means, for beginners */
  means: string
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

/** Which trend each average stands for. */
const averages: Partial<Record<IndicatorId, string>> = {
  ema20: 'short trend',
  ema50: 'medium trend',
  sma200: 'long trend',
}

const rsiWords = {
  overbought: {
    says: 'Risen fast',
    means: 'Often called overbought. It can stay this high for weeks, so it is no reason to sell.',
  },
  strong: { says: 'More rises than falls', means: 'Recent rises were bigger than recent falls.' },
  even: { says: 'Rises and falls in balance', means: 'Neither buyers nor sellers are ahead.' },
  weak: { says: 'More falls than rises', means: 'Recent falls were bigger than recent rises.' },
  oversold: {
    says: 'Fallen fast',
    means: 'Often called oversold. It can keep falling, so it is no reason to buy.',
  },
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
      const trend = averages[id]
      if (side === 'near') {
        return {
          says: `Price is close to ${name}`,
          means: 'One ordinary candle could take it to the other side, so it says little now.',
          figures,
        }
      }
      return {
        says: `Price ${side} ${name} for ${run}`,
        means: trend
          ? `The ${trend} points ${side === 'above' ? 'up' : 'down'}. An average follows the price, so it turns late.`
          : `On average, buyers of the day paid ${side === 'above' ? 'less' : 'more'} than the price now.`,
        figures,
      }
    }
    case 'supertrend': {
      const { way, candles, distance } = reading
      return {
        says: `${way === 'up' ? 'Uptrend' : 'Downtrend'} for ${lengthOf(candles, timeframe)}`,
        means: `It changes when the price closes ${way === 'up' ? 'below' : 'above'} its line. In a sideways market it changes often and means little.`,
        figures: `${formatPercent(distance)} from the line`,
      }
    }
    case 'rsi':
      return { ...rsiWords[reading.level], figures: `${formatRatio(reading.value)} of 100` }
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
        means: 'Compares a fast average with a slow one. Both follow the price, so it reacts late.',
        figures: `Line ${isRising ? 'above' : 'below'} signal, ${value > 0 ? 'above' : 'below'} zero`,
      }
    }
    case 'bollinger': {
      const { place, pace } = reading
      return {
        says: place === 'inside' ? 'Price inside its usual band' : `Price ${place} its usual band`,
        means:
          place === 'inside'
            ? 'Nothing unusual. The price is inside the band most of the time.'
            : 'An unusually big move. It can go on or turn back, and the band can’t tell which.',
        figures: `Band ${{ calm: 'narrower than', usual: 'as wide as', wild: 'wider than' }[pace]} usual`,
      }
    }
    case 'atr': {
      const { share, pace } = reading
      return {
        says: `Moves are ${paces[pace]} ${pace === 'usual' ? 'as' : 'than'} usual`,
        means: `The price moves about ${formatShare(share)} in one candle, up or down.`,
        figures: `${formatShare(share)} per candle`,
      }
    }
  }
}
