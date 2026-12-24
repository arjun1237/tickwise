import { cn } from 'cn'

import { formatPercent } from '@/lib/format/numbers'
import { formatAxisTime } from '@/lib/format/times'
import type { Market } from '@/lib/schemas/market-data'
import { useSize } from '@/ui-lib/common/use-size'

const HEIGHT = 72
const PADDING = 8
/** Half the handle of a range input, which stops this far from the edges */
const HANDLE = 8

/** The market's line through the day. Drag along it to move through time. */
export function DayTimeline({
  line,
  times,
  turns,
  position,
  market,
  onSeek,
}: {
  line: number[]
  times: number[]
  /** Positions of the turning points */
  turns: number[]
  position: number
  market: Market
  onSeek: (position: number) => void
}) {
  const { ref, width } = useSize<HTMLDivElement>()
  const last = line.length - 1
  const high = Math.max(...line, 0)
  const low = Math.min(...line, 0)
  const x = (i: number) => HANDLE + (i / Math.max(last, 1)) * (width - HANDLE * 2)
  const y = (move: number) => PADDING + ((high - move) / (high - low || 1)) * (HEIGHT - PADDING * 2)
  const path = (from: number, to: number) =>
    line
      .slice(from, to + 1)
      .map((move, i) => `${i ? 'L' : 'M'}${x(from + i)} ${y(move)}`)
      .join('')
  /** Between the line and zero. `side` keeps the part above or below zero. */
  const area = (side: (value: number) => number) => {
    const points = line.slice(0, position + 1).map((value, i) => `L${x(i)} ${y(side(value))}`)
    return `M${x(0)} ${y(0)}${points.join('')}L${x(position)} ${y(0)}Z`
  }
  const time = (i: number) => formatAxisTime(times[i]!, 'time', market)
  const move = line[position]!

  return (
    <div>
      <div
        ref={ref}
        className="relative rounded-md focus-within:ring-2 focus-within:ring-ring"
        style={{ height: HEIGHT }}
      >
        {width > 0 && (
          <svg aria-hidden width={width} height={HEIGHT} className="absolute inset-0">
            <line
              x1={0}
              x2={width}
              y1={y(0)}
              y2={y(0)}
              strokeDasharray="3 4"
              className="stroke-input"
            />
            <path d={area((value) => Math.max(value, 0))} className="fill-up/15" />
            <path d={area((value) => Math.min(value, 0))} className="fill-down/15" />
            <path d={path(position, last)} className="fill-none stroke-input" strokeWidth={2} />
            <path d={path(0, position)} className="fill-none stroke-primary" strokeWidth={2} />
            {turns.map((turn) => (
              <circle
                key={turn}
                cx={x(turn)}
                cy={y(line[turn]!)}
                r={4}
                strokeWidth={2}
                className={cn('fill-card', turn <= position ? 'stroke-primary' : 'stroke-input')}
              />
            ))}
            <line
              x1={x(position)}
              x2={x(position)}
              y1={0}
              y2={HEIGHT}
              className="stroke-foreground/50"
            />
            <circle cx={x(position)} cy={y(move)} r={5} className="fill-foreground" />
          </svg>
        )}
        <input
          type="range"
          aria-label="Time of day"
          aria-valuetext={`${time(position)}, market ${formatPercent(move)}`}
          min={0}
          max={last}
          value={position}
          onChange={(event) => onSeek(Number(event.target.value))}
          className="absolute inset-0 size-full cursor-ew-resize opacity-0"
        />
      </div>
      <div
        aria-hidden
        className="flex justify-between px-2 pt-1 font-mono text-2xs text-muted-foreground"
      >
        <span>{time(0)}</span>
        <span>{time(last)}</span>
      </div>
    </div>
  )
}
