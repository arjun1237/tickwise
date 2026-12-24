import { heikinAshi } from '@/lib/market/candles'

import { Bars, Candles, Figure, Figures, Label, Line, Rule } from './drawing'
import { exampleCandles, joinCandles } from './example'
import { Lesson, Topic } from './lesson'
import { scaleTo } from './scale'

const range = (candles: { high: number; low: number }[]) =>
  candles.flatMap(({ high, low }) => [high, low])

export function ReadingCandles() {
  return (
    <Lesson
      id="candles"
      title="2. Reading a price chart"
      remember="A candle tells you what happened in one period. On its own, it doesn't tell you what comes next."
    >
      <Topic>What a candle is made of</Topic>
      <p>
        Each candle sums up one period, such as a day, with four prices. The thick part is the body,
        and the thin lines are the wicks.
      </p>
      <AnatomyFigure />
      <p>
        So a whole day of trading becomes one candle. You lose the order in which things happened,
        but you can see months at a glance.
      </p>
      <OneDayFigure />
      <Topic>What the shape tells you</Topic>
      <ShapesFigure />
      <Topic id="chart-types">Candles, line or Heikin-Ashi</Topic>
      <p>These three charts show exactly the same prices.</p>
      <ChartTypes />
      <Topic id="timeframes">Timeframes</Topic>
      <p>
        The timeframe is how long one candle covers. A longer one hides the small moves, so the same
        stock can fall on a 5-minute chart and rise on a weekly one. Choose the timeframe that fits
        how long you plan to hold.
      </p>
      <TimeframeFigure />
      <Topic id="volume">Volume</Topic>
      <p>
        The bars below a chart show how many shares were traded. A big move with high volume had
        many people behind it. With low volume, a few orders may have caused it.
      </p>
      <VolumeFigure />
    </Lesson>
  )
}

function AnatomyFigure() {
  const candles = [
    { x: 105, up: true, top: 'Close', bottom: 'Open', result: 'Closed higher' },
    { x: 235, up: false, top: 'Open', bottom: 'Close', result: 'Closed lower' },
  ]
  return (
    <Figure
      label="A green and a red candle. The green one opens at the bottom of its body and closes at the top. The red one opens at the top and closes at the bottom. The wicks of both reach the high and the low."
      height={230}
      caption="Open is the first price of the period, close the last, high the highest and low the lowest."
    >
      {candles.map(({ x, up, top, bottom, result }) => {
        const side = up ? -1 : 1
        const anchor = up ? 'end' : 'start'
        const points = [
          { y: 22, name: 'High', reach: 6 },
          { y: 62, name: top, reach: 24 },
          { y: 142, name: bottom, reach: 24 },
          { y: 178, name: 'Low', reach: 6 },
        ]
        return (
          <g key={result}>
            <g className={up ? 'fill-up stroke-up' : 'fill-down stroke-down'}>
              <line x1={x} x2={x} y1="22" y2="178" strokeWidth="3" />
              <rect x={x - 20} y="62" width="40" height="80" stroke="none" />
            </g>
            {points.map(({ y, name, reach }) => (
              <g key={name}>
                <Rule from={[x + side * reach, y]} to={[x + side * 42, y]} />
                <Label
                  x={x + side * 48}
                  y={y + 4}
                  anchor={anchor}
                  className="fill-foreground font-semibold"
                >
                  {name}
                </Label>
              </g>
            ))}
            <Label x={x} y={212} anchor="middle" className={up ? 'fill-up' : 'fill-down'}>
              {result}
            </Label>
          </g>
        )
      })}
      <Label x={170} y={106} anchor="middle">
        Body
      </Label>
      <Rule from={[128, 102]} to={[150, 102]} />
      <Rule from={[190, 102]} to={[212, 102]} />
      <Label x={170} y={46} anchor="middle">
        Wick
      </Label>
      <Rule from={[109, 42]} to={[152, 42]} />
      <Rule from={[188, 42]} to={[231, 42]} />
    </Figure>
  )
}

function OneDayFigure() {
  const day = [
    50, 46, 41, 36, 30, 27, 32, 38, 45, 43, 50, 58, 66, 74, 80, 77, 83, 90, 86, 79, 74, 76,
  ]
  const scale = scaleTo(day.length, day, { left: 8, right: 210, top: 24, bottom: 150 })
  const candle = {
    open: day[0]!,
    close: day.at(-1)!,
    high: Math.max(...day),
    low: Math.min(...day),
  }
  const marks = [
    { name: 'High', value: candle.high },
    { name: 'Close', value: candle.close },
    { name: 'Open', value: candle.open },
    { name: 'Low', value: candle.low },
  ]
  return (
    <Figure
      label="On the left, the price during one day: it opens in the middle, falls to its low, rises to its high and closes a little lower. On the right, the one candle that sums up this day."
      height={175}
      caption="The price fell first and then recovered. The candle keeps the four key prices of the day."
    >
      {marks.map(({ name, value }) => (
        <g key={name}>
          <Rule
            from={[8, scale.y(value)]}
            to={[282, scale.y(value)]}
            dashed
            className="stroke-input"
          />
          <Label x={290} y={scale.y(value) + 4} className="fill-foreground">
            {name}
          </Label>
        </g>
      ))}
      <Line values={day} scale={scale} className="stroke-primary" />
      <Candles candles={[candle]} scale={{ x: () => 256, y: scale.y, step: 36 }} />
      <Label x={105} y={170} anchor="middle">
        The day, minute by minute
      </Label>
      <Label x={256} y={170} anchor="middle">
        One candle
      </Label>
    </Figure>
  )
}

function ShapesFigure() {
  const shapes = [
    { name: 'Long body', open: 15, close: 85, high: 90, low: 10 },
    { name: 'Tiny body', open: 49, close: 52, high: 80, low: 20 },
    { name: 'Low wick', open: 66, close: 82, high: 87, low: 10 },
    { name: 'High wick', open: 34, close: 18, high: 90, low: 13 },
  ]
  const scale = scaleTo(4, [0, 100], { bottom: 130 })
  return (
    <>
      <Figure
        label="Four candles: one with a long body, one with a tiny body, one with a long lower wick and one with a long upper wick."
        height={160}
      >
        <Candles candles={shapes} scale={{ ...scale, step: 34 }} />
        {shapes.map(({ name }, i) => (
          <Label key={name} x={scale.x(i)} y={152} anchor="middle" className="fill-foreground">
            {name}
          </Label>
        ))}
      </Figure>
      <ul>
        <li>
          <strong>Long body:</strong> one side was in control for most of the period. Here it was
          the buyers.
        </li>
        <li>
          <strong>Tiny body:</strong> it ended about where it began. Neither side won. Traders call
          this a doji.
        </li>
        <li>
          <strong>Long lower wick:</strong> the price fell a lot, but buyers pushed it back up.
        </li>
        <li>
          <strong>Long upper wick:</strong> the price rose a lot, but sellers pushed it back down.
        </li>
      </ul>
    </>
  )
}

function ChartTypes() {
  const candles = exampleCandles(72).slice(-32)
  const averaged = heikinAshi(exampleCandles(72)).slice(-32)
  const scale = scaleTo(32, range([...candles, ...averaged]), { bottom: 140 })
  return (
    <Figures>
      <Figure
        label="The example prices as candles."
        height={150}
        caption={
          <>
            <strong>Candles</strong> show the most: the full range of every period and who won it.
          </>
        }
      >
        <Candles candles={candles} scale={scale} />
      </Figure>
      <Figure
        label="The same prices as a line through the closing prices."
        height={150}
        caption={
          <>
            <strong>Line</strong> joins only the closing prices. Good for a quick look or a long
            period, but it hides the swings in between.
          </>
        }
      >
        <Line values={candles.map(({ close }) => close)} scale={scale} className="stroke-primary" />
      </Figure>
      <Figure
        label="The same prices as Heikin-Ashi candles, with longer runs of one colour."
        height={150}
        caption={
          <>
            <strong>Heikin-Ashi</strong> averages each candle with the one before. Trends show as
            long runs of one colour, but turns appear later and the prices were never traded.
          </>
        }
      >
        <Candles candles={averaged} scale={scale} />
      </Figure>
    </Figures>
  )
}

function TimeframeFigure() {
  const days = exampleCandles(60).slice(-30)
  const weeks = joinCandles(days, 5)
  return (
    <Figures>
      <Figure
        label="Thirty daily candles with many small moves up and down."
        height={150}
        caption="1D: 30 candles, one for each trading day."
      >
        <Candles candles={days} scale={scaleTo(30, range(days), { bottom: 140 })} />
      </Figure>
      <Figure
        label="The same prices as six weekly candles, in which the direction is easier to see."
        height={150}
        caption="1W: the same 30 days as 6 candles of five trading days each."
      >
        <Candles
          candles={weeks}
          scale={{ ...scaleTo(6, range(weeks), { bottom: 140 }), step: 30 }}
        />
      </Figure>
    </Figures>
  )
}

function VolumeFigure() {
  // Two bigger moves: the first with many trades behind it, the second with few
  const closes = [50, 51, 50, 52, 51, 60, 61, 60, 62, 61, 60, 61, 70, 69, 70, 68]
  const volume = [22, 18, 20, 24, 19, 88, 52, 34, 28, 22, 20, 18, 15, 14, 12, 16]
  const candles = closes.map((close, i) => {
    const open = closes[i - 1] ?? 49
    return { open, close, high: Math.max(open, close) + 1, low: Math.min(open, close) - 1 }
  })
  const scale = scaleTo(16, range(candles), { top: 22, bottom: 115 })
  const volumeScale = scaleTo(16, [0, ...volume], { top: 130, bottom: 185 })
  return (
    <Figure
      label="Candles with volume bars below them. The first big rise has a very high volume bar and the second a low one."
      height={190}
      caption="Both rises are about the same size. Far more shares changed hands in the first one."
    >
      <Candles candles={candles} scale={scale} />
      <Bars
        values={volume}
        base={0}
        scale={volumeScale}
        className={(i) => (candles[i]!.close < candles[i]!.open ? 'fill-down' : 'fill-up')}
      />
      <Label x={scale.x(5)} y={44} anchor="middle" className="fill-foreground">
        Many trades
      </Label>
      <Label x={scale.x(12)} y={14} anchor="middle" className="fill-foreground">
        Few trades
      </Label>
      <Label x={8} y={138}>
        Volume
      </Label>
    </Figure>
  )
}
