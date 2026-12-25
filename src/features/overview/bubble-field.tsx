import { Link } from '@tanstack/react-router'
import { cn } from 'cn'
import type { Dispatch, SetStateAction } from 'react'

import { bubblePosition, packBubbles } from '@/lib/bubbles'
import { heatColour } from '@/lib/color'
import { direction, formatPercent } from '@/lib/format/numbers'
import { parseSymbol } from '@/lib/market/symbols'
import type { Stock } from '@/lib/schemas/market-data'
import { useChartColors } from '@/ui-lib/charts/colors'
import { useSize } from '@/ui-lib/common/use-size'
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/ui-lib/primitives/hover-card'

import { BubbleCard } from './bubble-card'

export interface BubbleRow {
  stock: Stock
  price: number
  /** Since the previous close */
  move: number
  /** What the company is worth. Fixed for the day, or bubbles would swap places. */
  size: number
  /** From the open until the moment shown */
  prices: number[]
}

/** Names don't get smaller than this. Longer ones end in an ellipsis. */
const SMALLEST_FONT = 9
const LARGEST_FONT = 14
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
  onActivate: Dispatch<SetStateAction<string | undefined>>
}) {
  const colors = useChartColors()
  const { ref, width, height } = useSize<HTMLDivElement>()
  const isNarrow = width > 0 && width < NARROW && rows.length > NARROW_COUNT
  const shown = isNarrow ? [...rows].sort((a, b) => b.size - a.size).slice(0, NARROW_COUNT) : rows
  const items = shown.map(({ stock, size, move }) => ({
    id: stock.symbol,
    size,
    value: move,
  }))
  const bubbles = width > 0 ? packBubbles(items, width, height, limit) : []
  const places = new Map(bubbles.map((bubble) => [bubble.id, bubble]))
  const timing = { transitionDuration: `${stepTime}ms` }

  return (
    <div className="relative h-104 overflow-hidden">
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
          {shown.map((row) => {
            const { stock, move } = row
            const bubble = places.get(stock.symbol)
            if (!bubble) return null
            const { x, y, radius } = bubble
            const { ticker } = parseSymbol(stock.symbol)
            const fontSize = Math.max(
              Math.min((radius * 2.1) / Math.max(ticker.length, 4), LARGEST_FONT),
              SMALLEST_FONT,
            )
            const isActive = active?.stock.symbol === stock.symbol
            const isDimmed = active && active.stock.sector !== stock.sector
            return (
              <li
                key={stock.symbol}
                className="absolute top-0 left-0 transition-transform ease-linear motion-reduce:transition-none"
                style={{ ...timing, transform: `translate(${x - radius}px, ${y - radius}px)` }}
              >
                <HoverCard
                  open={isActive}
                  // The next bubble can open before this one closes
                  onOpenChange={(open) =>
                    onActivate((current) =>
                      open ? stock.symbol : current === stock.symbol ? undefined : current,
                    )
                  }
                  openDelay={80}
                  closeDelay={80}
                >
                  <HoverCardTrigger asChild>
                    <Link
                      to="/stocks/$symbol"
                      params={{ symbol: stock.symbol }}
                      aria-label={`${stock.name} ${formatPercent(move)}`}
                      className={cn(
                        'flex flex-col items-center justify-center rounded-full border leading-tight outline-none',
                        'transition-[width,height,background-color,opacity] ease-linear hover:border-foreground focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none',
                        outline[direction(move)],
                        isActive && 'border-foreground',
                        isDimmed && 'opacity-30',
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
                      <span className="max-w-full truncate px-1 font-semibold" style={{ fontSize }}>
                        {ticker}
                      </span>
                      {radius >= ROOM_FOR_MOVE && (
                        <span className="font-mono text-2xs">{formatPercent(move)}</span>
                      )}
                    </Link>
                  </HoverCardTrigger>
                  {/* Ignores the pointer, so that it never blocks the bubbles behind it */}
                  <HoverCardContent
                    side="top"
                    updatePositionStrategy="always"
                    className="pointer-events-none"
                  >
                    <BubbleCard row={row} rows={rows} shown={shown} />
                  </HoverCardContent>
                </HoverCard>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
