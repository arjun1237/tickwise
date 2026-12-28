import type { TermId } from '@/lib/glossary'
import { isIntraday } from '@/lib/market/candles'
import type { ChartType, IndicatorId } from '@/lib/schemas/chart'
import type { Timeframe } from '@/lib/schemas/market-data'

export const chartTypeNames: Record<ChartType, string> = {
  candles: 'Candles',
  line: 'Line',
  'heikin-ashi': 'Heikin-Ashi',
}

interface Indicator {
  name: string
  /** What it tells, in plain words */
  about: string
  /** Its entry in the glossary */
  term: TermId
  /** Has its own pane below the price */
  hasPane?: boolean
  intradayOnly?: boolean
  /** Can't be worked out for an index, which has no trades of its own */
  needsVolume?: boolean
}

export const indicators: Record<IndicatorId, Indicator> = {
  ema20: {
    name: 'EMA 20',
    term: 'ema',
    about: 'Average of about 20 candles. Follows short trends closely.',
  },
  ema50: {
    name: 'EMA 50',
    term: 'ema',
    about: 'Average of about 50 candles. Shows the medium trend.',
  },
  sma200: {
    name: 'SMA 200',
    term: 'sma',
    about: 'Plain average of 200 candles. Shows the long trend.',
  },
  bollinger: {
    name: 'Bollinger Bands',
    term: 'bollinger',
    about: 'A band that widens when the price moves more than usual.',
  },
  vwap: {
    name: 'VWAP',
    term: 'vwap',
    about: "The day's average traded price. For timeframes up to 1H.",
    intradayOnly: true,
    needsVolume: true,
  },
  supertrend: {
    name: 'Supertrend',
    term: 'supertrend',
    about: 'Trails below the price in an uptrend and above it in a downtrend.',
  },
  rsi: {
    name: 'RSI 14',
    term: 'rsi',
    about: 'From 0 to 100. Above 70 it has risen fast, below 30 it has fallen fast.',
    hasPane: true,
  },
  macd: {
    name: 'MACD',
    term: 'macd',
    about: 'Compares a fast and a slow average to show momentum.',
    hasPane: true,
  },
  atr: {
    name: 'ATR 14',
    term: 'atr',
    about: 'How far the price usually moves in one candle.',
    hasPane: true,
  },
}

export const isAvailable = (id: IndicatorId, timeframe: Timeframe, hasVolume = true) =>
  (!indicators[id].intradayOnly || isIntraday(timeframe)) &&
  (!indicators[id].needsVolume || hasVolume)
