import { Link } from '@tanstack/react-router'
import { cn } from 'cn'

import { bubblePosition, packBubbles } from '@/lib/bubbles'
import { heatColour } from '@/lib/color'
import { direction, formatPercent } from '@/lib/format/numbers'
import { parseSymbol } from '@/lib/market/symbols'
import type { Stock } from '@/lib/schemas/market-data'
import { useChartColors } from '@/ui-lib/charts/colors'
import { useSize } from '@/ui-lib/common/use-size'

export interface BubbleRow {
  stock: Stock
  price: number
  /** Since the previous close */
  move: number
  /** What the company is worth. Fixed for the day, or bubbles would swap places. */
  size: number
}

/** Smaller tickers can't be read, so those bubbles stay empty. */
const SMALLEST_FONT = 9
const ROOM_FOR_MOVE = 25
/** Below this width, all stocks together would leave no room for names. */
const NARROW = 560
const NARROW_COUNT = 15

const outline = { up: 'border-up/70', down: 'border-down/70', flat: 'border-input' }

/** Every stock as a bubble: fallers on the left, risers on the right. */
export function BubbleField({
  rows,
  limit,
  stepTime,
  active,
  onActivate,
}: {
  rows: BubbleRow[]
  /** The move at both ends of the scale */
  limit: number
  /** How long the bubbles take to their next place, in milliseconds */
  stepTime: number
  active?: BubbleRow
  onActivate: (symbol: string | undefined) => void
}) {
  const colors = useChartColors()
  const { ref, width, height } = useSize<HTMLDivElement>()
  const isNarrow = width > 0 && width < NARROW && rows.length > NARROW_COUNT
  const shown = isNarrow ? [...rows].sort((a, b) => b.size - a.size).slice(0, NARROW_COUNT) : rows
  const items = shown.map(({ stock, size, move }) => ({ id: stock.symbol, size, value: move }))
  const bubbles = width > 0 ? packBubbles(items, width, height, limit) : []
  const places = new Map(bubbles.map((bubble) => [bubble.id, bubble]))
  const timing = { transitionDuration: `${stepTime}ms` }

  return (
    <div className="relative h-88 overflow-hidden">
      <div
        aria-hidden
        className="absolute top-1/4 left-[8%] h-1/2 w-1/3 rounded-full bg-down/10 blur-3xl"
      />
      <div
        aria-hidden
        className="absolute top-1/4 right-[8%] h-1/2 w-1/3 rounded-full bg-up/10 blur-3xl"
      />
      <div ref={ref} className="absolute inset-x-0 top-2 bottom-8">
        {width > 0 &&
          [-limit, -limit / 2, 0, limit / 2, limit].map((move) => (
            <div
              key={move}
              aria-hidden
              className={cn(
                'absolute inset-y-0 border-l',
                move === 0 ? 'border-input' : 'border-dashed',
              )}
              style={{ left: bubblePosition(move, width, height, limit) }}
            >
              <span className="absolute top-full -translate-x-1/2 pt-1.5 font-mono text-2xs text-muted-foreground">
                {formatPercent(move)}
              </span>
            </div>
          ))}
        {isNarrow && (
          <p className="absolute top-0 left-4 text-2xs text-muted-foreground">
            The {NARROW_COUNT} most valuable companies
          </p>
        )}
        <ul>
          {/* In a fixed order, so that elements keep their place while they move */}
          {shown.map(({ stock, move }) => {
            const bubble = places.get(stock.symbol)
            if (!bubble) return null
            const { x, y, radius } = bubble
            const { ticker } = parseSymbol(stock.symbol)
            const fontSize = Math.min((radius * 2.4) / Math.max(ticker.length, 4), 14)
            const hasTicker = fontSize >= SMALLEST_FONT
            return (
              <li
                key={stock.symbol}
                className="absolute top-0 left-0 transition-transform ease-linear motion-reduce:transition-none"
                style={{ ...timing, transform: `translate(${x - radius}px, ${y - radius}px)` }}
              >
                <Link
                  to="/stocks/$symbol"
                  params={{ symbol: stock.symbol }}
                  aria-label={`${stock.name} ${formatPercent(move)}`}
                  onMouseEnter={() => onActivate(stock.symbol)}
                  onMouseLeave={() => onActivate(undefined)}
                  onFocus={() => onActivate(stock.symbol)}
                  onBlur={() => onActivate(undefined)}
                  className={cn(
                    'flex flex-col items-center justify-center rounded-full border leading-tight outline-none',
                    'transition-[width,height,background-color,opacity] ease-linear hover:border-foreground focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none',
                    outline[direction(move)],
                    active && active.stock.sector !== stock.sector && 'opacity-30',
                  )}
                  style={{
                    ...timing,
                    width: radius * 2,
                    height: radius * 2,
                    backgroundColor: heatColour(move, {
                      up: colors.up,
                      down: colors.down,
                      flat: colors.tile,
                    }),
                  }}
                >
                  {hasTicker && (
                    <span className="font-semibold" style={{ fontSize }}>
                      {ticker}
                    </span>
                  )}
                  {hasTicker && radius >= ROOM_FOR_MOVE && (
                    <span className="font-mono text-2xs">{formatPercent(move)}</span>
                  )}
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
