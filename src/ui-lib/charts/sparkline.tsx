import { cn } from 'cn'

const WIDTH = 100
const HEIGHT = 28
const EDGE = 2

/** A line without axes, for the shape of a price in a table. Takes the text colour. */
export function Sparkline({
  values,
  label,
  className,
}: {
  values: number[]
  /** Says in words what the line shows, for screen readers */
  label: string
  className?: string
}) {
  const [low, high] = [Math.min(...values), Math.max(...values)]
  const scale = high > low ? (HEIGHT - 2 * EDGE) / (high - low) : 0
  const points = values.map((value, i) => {
    const x = (i / Math.max(1, values.length - 1)) * WIDTH
    return `${x.toFixed(1)},${(HEIGHT - EDGE - (value - low) * scale).toFixed(1)}`
  })
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="none"
      className={cn('h-7 w-24', className)}
    >
      <polyline
        points={points.join(' ')}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}
