import type { ReactNode } from 'react'

import type { Series } from '@/lib/indicators/smoothing'
import type { Candle } from '@/lib/schemas/market-data'
import { cn } from '@/ui-lib/utils'

import { pathOf, WIDTH, type Scale } from './scale'

/** A drawing with its explanation below it. */
export function Figure({
  label,
  height,
  legend,
  caption,
  children,
}: {
  /** Says what the drawing shows, for people who can't see it */
  label: string
  height: number
  legend?: { colour: string; name: string }[]
  caption?: ReactNode
  children: ReactNode
}) {
  return (
    <figure className="grid content-start gap-2 rounded-xl border bg-card p-3">
      <svg
        viewBox={`0 0 ${WIDTH} ${height}`}
        role="img"
        aria-label={label}
        className="mx-auto w-full max-w-md"
      >
        {children}
      </svg>
      {legend && (
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {legend.map(({ colour, name }) => (
            <li key={name} className="flex items-center gap-1.5">
              <span aria-hidden className={cn('h-0.5 w-4', colour)} />
              {name}
            </li>
          ))}
        </ul>
      )}
      {caption && <figcaption className="text-sm leading-relaxed">{caption}</figcaption>}
    </figure>
  )
}

/** Drawings side by side where there is room. */
export const Figures = ({ children }: { children: ReactNode }) => (
  <div className="grid gap-4 md:grid-cols-2">{children}</div>
)

export function Label({
  x,
  y,
  anchor = 'start',
  className,
  children,
}: {
  x: number
  y: number
  anchor?: 'start' | 'middle' | 'end'
  className?: string
  children: ReactNode
}) {
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      className={cn('fill-muted-foreground text-[13px]', className)}
    >
      {children}
    </text>
  )
}

/** A straight line, dashed to mark a level. */
export function Rule({
  from,
  to,
  dashed,
  className = 'stroke-muted-foreground',
}: {
  from: [x: number, y: number]
  to: [x: number, y: number]
  dashed?: boolean
  className?: string
}) {
  return (
    <line
      x1={from[0]}
      y1={from[1]}
      x2={to[0]}
      y2={to[1]}
      strokeDasharray={dashed ? '4 4' : undefined}
      className={className}
    />
  )
}

export function Line({
  values,
  scale,
  className,
  width = 2,
  dashed,
}: {
  values: Series
  scale: Pick<Scale, 'x' | 'y'>
  className: string
  width?: number
  dashed?: boolean
}) {
  return (
    <path
      d={pathOf(values, scale)}
      strokeWidth={width}
      strokeDasharray={dashed ? '4 4' : undefined}
      strokeLinejoin="round"
      strokeLinecap="round"
      className={cn('fill-none', className)}
    />
  )
}

export function Candles({
  candles,
  scale: { x, y, step },
}: {
  candles: Pick<Candle, 'open' | 'high' | 'low' | 'close'>[]
  scale: Scale
}) {
  const width = Math.max(2, step * 0.65)
  return candles.map(({ open, high, low, close }, i) => (
    <g key={i} className={close < open ? 'fill-down stroke-down' : 'fill-up stroke-up'}>
      <line x1={x(i)} x2={x(i)} y1={y(high)} y2={y(low)} strokeWidth={Math.min(2, step / 5)} />
      <rect
        x={x(i) - width / 2}
        y={y(Math.max(open, close))}
        width={width}
        height={Math.max(1, Math.abs(y(open) - y(close)))}
        stroke="none"
      />
    </g>
  ))
}

/** Bars that start at `base`, such as volume. */
export function Bars({
  values,
  base,
  scale: { x, y, step },
  className,
}: {
  values: Series
  base: number
  scale: Scale
  /** The colour of each bar */
  className: (index: number) => string
}) {
  const width = Math.max(1.5, step * 0.65)
  return values.map(
    (value, i) =>
      value !== null && (
        <rect
          key={i}
          x={x(i) - width / 2}
          y={Math.min(y(value), y(base))}
          width={width}
          height={Math.abs(y(value) - y(base))}
          className={className(i)}
        />
      ),
  )
}
