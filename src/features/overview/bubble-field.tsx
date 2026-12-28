import { Link } from '@tanstack/react-router'
import { cn } from 'cn'
import { useState, type Dispatch, type SetStateAction } from 'react'

import { bubblePosition, freeHidden, planLanes, type BubblePath, type Lane } from '@/lib/bubbles'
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
  /** Every move of the day so far, up to the latest one, whatever moment is shown */
  path: number[]
}

/** Names don't get smaller than this. Longer ones end in an ellipsis. */
const SMALLEST_FONT = 9
const LARGEST_FONT = 14
const ROOM_FOR_MOVE = 25
/** Below this width, all stocks together would leave no room for names. */
const NARROW = 560
const NARROW_COUNT = 15

const outline = { up: 'border-up/70', down: 'border-down/70', flat: 'border-input' }

/** The height and size of each bubble. They stay as they are while prices change. */
function useLanes(
  items: BubblePath[],
  width: number,
  height: number,
  limit: number,
  isLatest: boolean,
) {
  const [plan, setPlan] = useState<{ field: string; prices: string; lanes: Lane[] }>()
  const field = [width, height, ...items.map(({ id }) => id)].join()
  const prices = [limit, ...items.map(({ path }) => path.at(-1))].join()
  if (width === 0) return []
  if (plan?.field === field && (plan.prices === prices || !isLatest)) return plan.lanes
  const lanes =
    plan?.field === field
      ? freeHidden(plan.lanes, items, width, height, limit)
      : planLanes(items, width, height, limit)
  setPlan({ field, prices, lanes })
  return lanes
}

/** Every stock as a bubble: fallers on the left, risers on the right. */
export function BubbleField({
  rows,
  limit,
  stepTime,
  isLatest,
  active,
  onActivate,
}: {
  rows: BubbleRow[]
  /** The move at both ends of the scale */
  limit: number
  /** How long the bubbles take to their next place, in milliseconds */
  stepTime: number
  /** Shows the latest prices, and not an earlier moment */
  isLatest: boolean
  active?: BubbleRow
  onActivate: Dispatch<SetStateAction<string | undefined>>
}) {
  const colors = useChartColors()
  const { ref, width, height } = useSize<HTMLDivElement>()
  const isNarrow = width > 0 && width < NARROW && rows.length > NARROW_COUNT
  const shown = isNarrow ? [...rows].sort((a, b) => b.size - a.size).slice(0, NARROW_COUNT) : rows
  const items = shown.map(({ stock, size, path }) => ({ id: stock.symbol, size, path }))
  // The biggest first
  const lanes = useLanes(items, width, height, limit, isLatest)
  const places = new Map(lanes.map((lane, i) => [lane.id, { ...lane, layer: i }]))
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
      <div ref={ref} className={cn('absolute inset-x-0 bottom-8', isNarrow ? 'top-7' : 'top-2')}>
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
          <p className="absolute -top-5 left-4 text-2xs text-muted-foreground">
            The {NARROW_COUNT} most valuable companies
          </p>
        )}
        <ul className="isolate">
          {/* In a fixed order, so that elements keep their place while they move */}
          {shown.map((row) => {
            const { stock, move } = row
            const bubble = places.get(stock.symbol)
            if (!bubble) return null
            const { y, radius, layer } = bubble
            const x = bubblePosition(move, width, height, limit)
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
                style={{
                  ...timing,
                  transform: `translate(${x - radius}px, ${y - radius}px)`,
                  // Small ones pass in front of big ones, so that they never disappear
                  zIndex: isActive ? lanes.length : layer,
                }}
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
