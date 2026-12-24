import type { ReactNode } from 'react'

import { Figure, Figures, Label, Line, Rule } from './drawing'
import { Lesson, Topic } from './lesson'
import { scaleTo } from './scale'

export function Trends() {
  return (
    <Lesson
      id="trends"
      title="3. Trends, support and resistance"
      remember="Trends and levels are easy to see afterwards and hard to see while they form. All of them end at some point."
    >
      <Topic>Which way it is going</Topic>
      <p>
        Prices never move in a straight line. To find the trend, compare the peaks with each other
        and the dips with each other.
      </p>
      <Figures>
        <Swings
          label="A line that rises in waves. Each peak and each dip is higher than the one before."
          points={[20, 45, 33, 62, 48, 80, 65, 95]}
          peaks="Higher highs"
          dips="Higher lows"
          caption={
            <>
              <strong>Uptrend:</strong> each peak and each dip is higher than the last.
            </>
          }
        />
        <Swings
          label="A line that falls in waves. Each peak and each dip is lower than the one before."
          points={[95, 65, 80, 48, 62, 33, 45, 20]}
          peaks="Lower highs"
          dips="Lower lows"
          caption={
            <>
              <strong>Downtrend:</strong> each peak and each dip is lower than the last.
            </>
          }
        />
      </Figures>
      <p>
        If the peaks and dips stay at about the same height, the price is moving sideways. Many
        stocks do this much of the time, and it is where trend indicators fail most often.
      </p>
      <Topic id="support">Support and resistance</Topic>
      <p>
        Sometimes a price turns around at about the same level again and again. Below the price,
        such a level is called support: buyers stepped in there before. Above it, it is called
        resistance: sellers did.
      </p>
      <Figures>
        <LevelFigure
          label="A price that moves between two dashed lines, support below and resistance above, and then rises above the upper one."
          points={[50, 78, 30, 79, 29, 80, 32, 98]}
          caption={
            <>
              <strong>Breakout:</strong> the price leaves the range. Some traders see this as the
              start of a new trend.
            </>
          }
        />
        <LevelFigure
          label="A price that moves between the same two lines, rises a little above the upper one and falls back below the lower one."
          points={[50, 78, 30, 79, 29, 80, 32, 91, 14]}
          caption={
            <>
              <strong>False breakout:</strong> it looks the same at first, but the price falls
              straight back. This happens often.
            </>
          }
        />
      </Figures>
      <p>
        Think of these levels as areas and not as exact prices. They work partly because many people
        watch them, and they stop working without warning.
      </p>
    </Lesson>
  )
}

function Swings({
  label,
  points,
  peaks,
  dips,
  caption,
}: {
  label: string
  points: number[]
  peaks: string
  dips: string
  caption: ReactNode
}) {
  const scale = scaleTo(points.length, points, { top: 34, bottom: 135 })
  const isPeak = (i: number) => points[i]! > (points[i - 1] ?? points[i + 1]!)
  // The ends are not turning points
  const turns = points.map((_, i) => i).slice(1, -1)
  return (
    <Figure
      label={label}
      height={170}
      legend={[
        { colour: 'bg-foreground', name: peaks },
        { colour: 'bg-warning', name: dips },
      ]}
      caption={caption}
    >
      <Line values={points} scale={scale} className="stroke-primary" />
      {[true, false].map((wanted) => {
        const chosen = points.map((point, i) =>
          turns.includes(i) && isPeak(i) === wanted ? point : null,
        )
        const known = chosen.flatMap((point, i) => (point === null ? [] : [{ point, i }]))
        const [first, last] = [known[0]!, known.at(-1)!]
        const lift = wanted ? -12 : 12
        return (
          <g key={String(wanted)}>
            <Rule
              dashed
              from={[scale.x(first.i), scale.y(first.point) + lift]}
              to={[scale.x(last.i), scale.y(last.point) + lift]}
              className={wanted ? 'stroke-foreground' : 'stroke-warning'}
            />
            {known.map(({ point, i }) => (
              <circle
                key={i}
                cx={scale.x(i)}
                cy={scale.y(point)}
                r="4.5"
                className={wanted ? 'fill-foreground' : 'fill-warning'}
              />
            ))}
          </g>
        )
      })}
    </Figure>
  )
}

function LevelFigure({
  label,
  points,
  caption,
}: {
  label: string
  points: number[]
  caption: ReactNode
}) {
  const scale = scaleTo(points.length, [10, 100], { bottom: 145 })
  return (
    <Figure label={label} height={155} caption={caption}>
      {[
        { name: 'Resistance', value: 81, below: false },
        { name: 'Support', value: 28, below: true },
      ].map(({ name, value, below }) => (
        <g key={name}>
          <Rule dashed from={[8, scale.y(value)]} to={[332, scale.y(value)]} />
          <Label x={8} y={scale.y(value) + (below ? 17 : -7)}>
            {name}
          </Label>
        </g>
      ))}
      <Line values={points} scale={scale} className="stroke-primary" />
    </Figure>
  )
}
