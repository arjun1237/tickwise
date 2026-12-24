import type { TermId } from '@/lib/glossary'
import { isIntraday } from '@/lib/market/candles'
import type { ChartSetup, IndicatorId } from '@/lib/schemas/chart'
import type { Timeframe } from '@/lib/schemas/market-data'

interface Indicator {
  name: string
  /** What it tells, in plain words */
  about: string
  /** Its entry in the glossary */
  term: TermId
  /** Has its own pane below the price */
  hasPane?: boolean
  intradayOnly?: boolean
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

export const isAvailable = (id: IndicatorId, timeframe: Timeframe) =>
  !indicators[id].intradayOnly || isIntraday(timeframe)

const PRICE_HEIGHT = 340
const VOLUME_HEIGHT = 70
const INDICATOR_HEIGHT = 100
const TIME_AXIS_HEIGHT = 28

/** Heights of the price, the volume and each indicator that has its own pane. */
export const paneHeights = ({ indicators: chosen }: ChartSetup) => [
  PRICE_HEIGHT,
  VOLUME_HEIGHT,
  ...chosen.filter((id) => indicators[id].hasPane).map(() => INDICATOR_HEIGHT),
]

/** Height of the whole chart in pixels. */
export const chartHeight = (setup: ChartSetup) =>
  paneHeights(setup).reduce((sum, pane) => sum + pane, TIME_AXIS_HEIGHT)
