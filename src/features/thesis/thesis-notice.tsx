import { useQueries } from '@tanstack/react-query'
import { Link, useLocation } from '@tanstack/react-router'
import { TriangleAlertIcon, XIcon } from 'lucide-react'
import { useState } from 'react'

import { stocksQuery } from '@/data/queries/stocks'
import { parseSymbol } from '@/lib/market/symbols'
import { describeCondition } from '@/lib/thesis/words'
import { Button } from '@/ui-lib/primitives/button'

import { useBreaks } from './use-breaks'

/** How many theses have a break the user hasn't looked at. Nothing without any. */
export function ThesisBadge() {
  const count = useBreaks().filter(({ unseen }) => unseen.length > 0).length
  if (count === 0) return null
  return (
    <span className="relative ml-1.5 inline-grid h-5 min-w-5 place-content-center rounded-full bg-primary px-1 text-xs font-semibold text-primary-foreground">
      <span aria-hidden>{count}</span>
      <span className="sr-only">
        , {count} {count === 1 ? 'has' : 'have'} a condition that no longer holds
      </span>
    </span>
  )
}

/**
 * Says on any page that a condition no longer holds. Closing it lasts until the next visit, as
 * the break stays on the thesis page until the user marks it as seen.
 */
export function ThesisNotice() {
  const [closed, setClosed] = useState<string[]>([])
  const isOnPage = useLocation({ select: ({ pathname }) => pathname.startsWith('/theses') })
  const keyOf = (symbol: string, kinds: { kind: string }[]) =>
    `${symbol} ${kinds.map(({ kind }) => kind).join()}`
  const waiting = useBreaks().filter(
    ({ thesis, unseen }) => unseen.length > 0 && !closed.includes(keyOf(thesis.symbol, unseen)),
  )
  const lists = useQueries({
    queries: [...new Set(waiting.map(({ thesis }) => parseSymbol(thesis.symbol).market))].map(
      stocksQuery,
    ),
  })
  const first = waiting[0]
  return (
    // Always there, as screen readers only announce what changes inside
    <div
      role="status"
      aria-label="Theses"
      className="pointer-events-none fixed inset-x-4 bottom-4 z-40 grid justify-items-end"
    >
      {first && !isOnPage && (
        <div className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border bg-popover p-4 text-sm shadow-lg">
          <TriangleAlertIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" />
          <div className="grid min-w-0 flex-1 justify-items-start gap-1.5">
            {waiting.length === 1 ? (
              <>
                <p className="font-semibold">
                  {lists
                    .flatMap(({ data }) => data ?? [])
                    .find(({ symbol }) => symbol === first.thesis.symbol)?.name ??
                    first.thesis.symbol}
                  : {first.unseen.length === 1 ? 'a condition no longer holds' : 'conditions broke'}
                </p>
                <p className="text-secondary-foreground">
                  {first.unseen
                    .map(({ kind, limit }) =>
                      describeCondition(kind, limit, parseSymbol(first.thesis.symbol).market),
                    )
                    .join('. ')}
                  .
                </p>
              </>
            ) : (
              <p className="font-semibold">
                {waiting.length} of your theses have a condition that no longer holds
              </p>
            )}
            <Button asChild variant="outline" className="mt-1">
              <Link
                to="/theses"
                search={waiting.length === 1 ? { stock: first.thesis.symbol } : {}}
              >
                Look at what changed
              </Link>
            </Button>
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Close"
            onClick={() =>
              setClosed([
                ...closed,
                ...waiting.map(({ thesis, unseen }) => keyOf(thesis.symbol, unseen)),
              ])
            }
          >
            <XIcon />
          </Button>
        </div>
      )}
    </div>
  )
}
