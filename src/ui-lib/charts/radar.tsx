const SIZE = { width: 376, height: 280 }
const CENTRE = { x: SIZE.width / 2, y: SIZE.height / 2 }
const RADIUS = 110
const LABEL_GAP = 12
const RINGS = [0.25, 0.5, 0.75, 1]

export interface RadarSeries {
  id: string
  colour: string
  isDashed?: boolean
  /** One for each axis, from 0 in the middle to 1 at the edge */
  values: number[]
}

/** The first axis points up, and the others follow clockwise. */
function pointAt(axis: number, count: number, distance: number) {
  const angle = (axis / count) * 2 * Math.PI - Math.PI / 2
  return {
    x: CENTRE.x + Math.cos(angle) * distance,
    y: CENTRE.y + Math.sin(angle) * distance,
  }
}

const shape = (values: number[]) =>
  values
    .map((value, i) => pointAt(i, values.length, value * RADIUS))
    .map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`)
    .join(' ')

function anchorAt(x: number) {
  if (Math.abs(x - CENTRE.x) < 1) return 'middle'
  return x > CENTRE.x ? 'start' : 'end'
}

/** Profiles laid over each other, on three axes or more. Plain SVG, so it needs no chart library. */
export function Radar({
  label,
  axes,
  series,
  className,
}: {
  /** Says in words what the chart shows, for screen readers */
  label: string
  axes: string[]
  series: RadarSeries[]
  className?: string
}) {
  const lines = RINGS.map((ring) => shape(axes.map(() => ring)))
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${SIZE.width} ${SIZE.height}`}
      className={className}
    >
      <g fill="none" stroke="var(--muted-foreground)" strokeOpacity={0.35}>
        {lines.map((points, i) => (
          <polygon key={RINGS[i]} points={points} />
        ))}
        {axes.map((name, i) => {
          const { x, y } = pointAt(i, axes.length, RADIUS)
          return <line key={name} x1={CENTRE.x} y1={CENTRE.y} x2={x} y2={y} />
        })}
      </g>
      {series.map(({ id, colour, isDashed, values }) => (
        <g key={id} stroke={colour} fill={colour}>
          <polygon
            points={shape(values)}
            fillOpacity={0.14}
            strokeWidth={2}
            strokeLinejoin="round"
            strokeDasharray={isDashed ? '5 4' : undefined}
          />
          {values.map((value, i) => {
            const { x, y } = pointAt(i, values.length, value * RADIUS)
            return <circle key={axes[i]} cx={x} cy={y} r={3} stroke="none" />
          })}
        </g>
      ))}
      {axes.map((name, i) => {
        const { x, y } = pointAt(i, axes.length, RADIUS + LABEL_GAP)
        return (
          <text
            key={name}
            x={x}
            y={y}
            textAnchor={anchorAt(x)}
            dominantBaseline="middle"
            className="fill-secondary-foreground text-xs font-medium"
          >
            {name}
          </text>
        )
      })}
    </svg>
  )
}
