import type { ReactNode } from 'react'

import { macd, rsi } from '@/lib/indicators/momentum'
import { ema, sma, supertrend } from '@/lib/indicators/trend'
import { atr, bollingerBands } from '@/lib/indicators/volatility'
import { vwap } from '@/lib/indicators/volume'

import { Bars, Candles, Figure, Label, Line, Rule } from './drawing'
import { exampleCandles } from './example'
import { Lesson, Topic } from './lesson'
import { scaleTo, WIDTH } from './scale'

export function Indicators() {
  return (
    <Lesson
      id="indicators"
      title="4. What indicators can and can't tell you"
      remember="Indicators only rearrange past prices and volume. None of them knows the future, and two that agree are often saying the same thing."
    >
      <p>
        An indicator is a calculation on past prices, and sometimes volume. It can make a chart
        easier to read. All of them give false signals, so each one below also says where it goes
        wrong. The drawings use the same calculations as the charts in Tickwise.
      </p>

      <Topic id="moving-averages">Moving averages: SMA and EMA</Topic>
      <Explained
        figure={<MovingAverages />}
        shows="The average closing price of the last candles. It smooths out the noise, so the direction is easier to see."
        read="A price above a rising average suggests an uptrend, and below a falling one a downtrend."
        wrong="It always lags behind. In a sideways market the price crosses it again and again, and each cross looks like a signal."
      >
        SMA stands for simple moving average and counts every candle equally. EMA stands for
        exponential moving average: recent candles count for more, so it turns sooner.
      </Explained>

      <Topic id="bollinger">Bollinger Bands</Topic>
      <Explained
        figure={<Bollinger />}
        shows="A moving average with a line above and below it. The lines move apart when the price swings more."
        read="Narrow bands mean a calm market. A price at the outer line has moved far from its average."
        wrong="Touching a line isn't a reason to turn around. In a strong trend, the price can follow the upper or lower line for a long time."
      />

      <Topic id="supertrend">Supertrend</Topic>
      <Explained
        figure={<Supertrend />}
        shows="One line that trails the price: below it in an uptrend, above it in a downtrend."
        read="When a candle closes beyond the line, it changes sides and the trend counts as turned."
        wrong="It reacts after the turn, so part of the move is already over. In a sideways market it keeps changing sides."
      />

      <Topic id="vwap">VWAP</Topic>
      <Explained
        figure={<Vwap />}
        shows="The volume-weighted average price: what the average share cost today. Bigger trades count for more."
        read="Above it, buyers of today are in profit on average. Large investors use it to check whether they got a fair price."
        wrong="It starts again every day, so it says nothing about longer periods. Late in the day it hardly moves."
      />

      <Topic id="rsi">RSI</Topic>
      <Explained
        figure={<Rsi />}
        shows="The relative strength index compares recent rises with recent falls, from 0 to 100."
        read="Above 70 is called overbought: it has risen fast. Below 30 is called oversold: it has fallen fast."
        wrong="Overbought doesn't mean it has to fall. In a strong uptrend, RSI can stay above 70 while the price keeps rising."
      />

      <Topic id="macd">MACD</Topic>
      <Explained
        figure={<Macd />}
        shows="Moving average convergence divergence: the gap between a fast and a slow average, with an average of that gap, called the signal line."
        read="When it crosses above its signal line, momentum is turning up. The bars show the distance between the two."
        wrong="It is made of averages, so it is late. Small crossings happen often and mean little."
      />

      <Topic id="atr">ATR</Topic>
      <Explained
        figure={<Atr />}
        shows="The average true range: how far the price usually moves in one candle."
        read="A rising ATR means bigger swings, so the same number of shares carries more risk."
        wrong="It says nothing about direction. It rises in a crash and in a rally alike."
      />
    </Lesson>
  )
}

function Explained({
  figure,
  shows,
  read,
  wrong,
  children,
}: {
  figure: ReactNode
  shows: string
  read: string
  wrong: string
  children?: ReactNode
}) {
  return (
    <div className="grid items-start gap-4 md:grid-cols-2">
      {figure}
      <div className="grid content-start gap-2 text-sm leading-relaxed">
        <p>
          <strong className="text-foreground">What it shows:</strong> {shows}
        </p>
        <p>
          <strong className="text-foreground">How people read it:</strong> {read}
        </p>
        <p>
          <strong className="text-warning">Where it goes wrong:</strong> {wrong}
        </p>
        {children && <p>{children}</p>}
      </div>
    </div>
  )
}

const SHOWN = 60
// More than is shown, because indicators need earlier candles to start from
const history = exampleCandles(150)
const recent = <T,>(values: T[]) => values.slice(-SHOWN)
const candles = recent(history)
const prices = candles.flatMap(({ high, low }) => [high, low])

function MovingAverages() {
  const simple = recent(sma(history, 20))
  const exponential = recent(ema(history, 20))
  const scale = scaleTo(SHOWN, [...prices, ...simple, ...exponential], { bottom: 170 })
  return (
    <Figure
      label="Candles with two smooth lines through them. The exponential average turns a little sooner than the simple one."
      height={180}
      legend={[
        { colour: 'bg-chart-ma', name: 'EMA 20' },
        { colour: 'bg-foreground', name: 'SMA 20' },
      ]}
    >
      <Candles candles={candles} scale={scale} />
      <Line values={simple} scale={scale} className="stroke-foreground" />
      <Line values={exponential} scale={scale} className="stroke-chart-ma" />
    </Figure>
  )
}

function Bollinger() {
  const bands = bollingerBands(history)
  const [upper, middle, lower] = [recent(bands.upper), recent(bands.middle), recent(bands.lower)]
  const scale = scaleTo(SHOWN, [...prices, ...upper, ...lower], { bottom: 170 })
  return (
    <Figure
      label="Candles between an upper and a lower line, with a dashed average in the middle. The lines are closer together where the price is calm."
      height={180}
      legend={[
        { colour: 'bg-chart-ma', name: 'Upper and lower line' },
        { colour: 'bg-muted-foreground', name: 'Average' },
      ]}
    >
      <Candles candles={candles} scale={scale} />
      <Line values={middle} scale={scale} width={1.5} dashed className="stroke-muted-foreground" />
      <Line values={upper} scale={scale} className="stroke-chart-ma" />
      <Line values={lower} scale={scale} className="stroke-chart-ma" />
    </Figure>
  )
}

function Supertrend() {
  const { line, trend } = supertrend(history)
  const [values, ways] = [recent(line), recent(trend)]
  const scale = scaleTo(SHOWN, [...prices, ...values], { bottom: 170 })
  const only = (way: 'up' | 'down') => values.map((value, i) => (ways[i] === way ? value : null))
  return (
    <Figure
      label="Candles with a line that is below them while the price rises and above them while it falls."
      height={180}
      legend={[
        { colour: 'bg-up', name: 'Uptrend: line below the price' },
        { colour: 'bg-down', name: 'Downtrend: line above it' },
      ]}
    >
      <Candles candles={candles} scale={scale} />
      <Line values={only('up')} scale={scale} width={2.5} className="stroke-up" />
      <Line values={only('down')} scale={scale} width={2.5} className="stroke-down" />
    </Figure>
  )
}

function Vwap() {
  // The first candles of the example are one trading day
  const day = exampleCandles(SHOWN)
  const values = vwap(day, 'IN')
  const scale = scaleTo(
    SHOWN,
    day.flatMap(({ high, low }) => [high, low]),
    { bottom: 170 },
  )
  return (
    <Figure
      label="One trading day of candles with a dashed line for the average traded price. The line moves less and less during the day."
      height={180}
      legend={[{ colour: 'bg-primary', name: 'VWAP' }]}
    >
      <Candles candles={day} scale={scale} />
      <Line values={values} scale={scale} width={2.5} dashed className="stroke-primary" />
    </Figure>
  )
}

const CLOSES = recent(history.map(({ close }) => close))

/** The price above, and room for an indicator below. */
function PriceAbove() {
  return (
    <>
      <Line
        values={CLOSES}
        scale={scaleTo(SHOWN, CLOSES, { bottom: 80 })}
        className="stroke-primary"
      />
      <Rule from={[0, 92]} to={[WIDTH, 92]} className="stroke-border" />
    </>
  )
}

const priceKey = { colour: 'bg-primary', name: 'Price' }

function Rsi() {
  // Bigger swings than the usual example, so that RSI passes both levels
  const swings = history.map((candle, i) => ({
    ...candle,
    close: 100 + 30 * Math.sin(i / 9) + 1.5 * Math.sin(i * 1.9),
  }))
  const closes = recent(swings.map(({ close }) => close))
  const values = recent(rsi(swings))
  const scale = scaleTo(SHOWN, [0, 100], { right: 306, top: 104, bottom: 190 })
  return (
    <Figure
      label="The price above and RSI below it. RSI goes over 70 after a fast rise and under 30 after a fast fall."
      height={195}
      legend={[priceKey, { colour: 'bg-warning', name: 'RSI 14' }]}
    >
      <Line
        values={closes}
        scale={scaleTo(SHOWN, closes, { right: 306, bottom: 80 })}
        className="stroke-primary"
      />
      <Rule from={[0, 92]} to={[WIDTH, 92]} className="stroke-border" />
      {[70, 30].map((level) => (
        <g key={level}>
          <Rule dashed from={[8, scale.y(level)]} to={[306, scale.y(level)]} />
          <Label x={312} y={scale.y(level) + 4}>
            {level}
          </Label>
        </g>
      ))}
      <Line values={values} scale={scale} className="stroke-warning" />
    </Figure>
  )
}

function Macd() {
  const all = macd(history)
  const [line, signal, histogram] = [recent(all.macd), recent(all.signal), recent(all.histogram)]
  const scale = scaleTo(SHOWN, [...line, ...signal, ...histogram, 0], { top: 104, bottom: 190 })
  return (
    <Figure
      label="The price above and MACD below it: two lines that cross each other, and bars for the distance between them."
      height={195}
      legend={[
        priceKey,
        { colour: 'bg-chart-ma', name: 'MACD' },
        { colour: 'bg-warning', name: 'Signal line' },
      ]}
    >
      <PriceAbove />
      <Bars
        values={histogram}
        base={0}
        scale={scale}
        className={(i) => ((histogram[i] ?? 0) < 0 ? 'fill-down' : 'fill-up')}
      />
      <Line values={signal} scale={scale} width={1.5} className="stroke-warning" />
      <Line values={line} scale={scale} className="stroke-chart-ma" />
    </Figure>
  )
}

function Atr() {
  // The usual example has equal swings throughout, so make the second half three times as wild
  const wild = exampleCandles(90).map((candle, i) => {
    const size = i < 60 ? 1 : 3
    const middle = (candle.open + candle.close) / 2
    const stretch = (value: number) => middle + (value - middle) * size
    return {
      ...candle,
      open: stretch(candle.open),
      close: stretch(candle.close),
      high: stretch(candle.high),
      low: stretch(candle.low),
    }
  })
  const shown = recent(wild)
  const values = recent(atr(wild))
  const scale = scaleTo(
    SHOWN,
    shown.flatMap(({ high, low }) => [high, low]),
    { bottom: 110 },
  )
  return (
    <Figure
      label="Small candles followed by much larger ones, with ATR below them. ATR rises when the candles get larger."
      height={195}
      legend={[{ colour: 'bg-chart-ma', name: 'ATR 14' }]}
    >
      <Candles candles={shown} scale={scale} />
      <Rule from={[0, 122]} to={[WIDTH, 122]} className="stroke-border" />
      <Line
        values={values}
        scale={scaleTo(SHOWN, [0, ...values], { top: 134, bottom: 190 })}
        className="stroke-chart-ma"
      />
    </Figure>
  )
}
