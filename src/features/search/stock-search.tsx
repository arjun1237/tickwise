import { useQueries } from '@tanstack/react-query'
import { SearchIcon } from 'lucide-react'
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'

import { stocksQuery } from '@/data/queries/stocks'
import { searchStocks } from '@/lib/market/search'
import { marketSchema, type Market } from '@/lib/schemas/market-data'
import { Button } from '@/ui-lib/primitives/button'
import { Skeleton } from '@/ui-lib/primitives/skeleton'
import { cn } from '@/ui-lib/utils'

const examples: Record<Market, string> = { IN: 'TCS', US: 'AAPL' }

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))

/** Finds stocks from both markets, or from one with `onlyMarket`. */
export function StockSearch({
  market,
  onSelect,
  label = 'Search stocks',
  exclude,
  onlyMarket,
  hasShortcut = false,
  className,
}: {
  /** Listed first when two stocks match equally well */
  market: Market
  onSelect: (symbol: string) => void
  label?: string
  /** Symbols to leave out, such as those already chosen */
  exclude?: string[]
  onlyMarket?: Market
  /** Pressing "/" anywhere jumps to it. For one search box on the page only. */
  hasShortcut?: boolean
  className?: string
}) {
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const [text, setText] = useState('')
  const [isOpen, setOpen] = useState(false)
  const [active, setActive] = useState(0)

  // Not a suspense query: the input has to stay usable while the list loads
  const queries = useQueries({
    queries: (onlyMarket ? [onlyMarket] : marketSchema.options).map((option) => ({
      ...stocksQuery(option),
      enabled: isOpen,
    })),
  })
  const stocks = queries.flatMap(({ data }) => data ?? [])
  const offered = exclude ? stocks.filter(({ symbol }) => !exclude.includes(symbol)) : stocks
  const hasFailed = queries.some(({ isError }) => isError)
  const isLoading = queries.some(({ isPending }) => isPending) && !hasFailed

  const isShown = isOpen && text.trim() !== ''
  const results = isShown && !isLoading ? searchStocks(offered, text, market) : []

  useEffect(() => {
    if (!hasShortcut) return
    const focusOnSlash = (event: globalThis.KeyboardEvent) => {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return
      if (isTyping(event.target)) return
      event.preventDefault()
      input.current?.focus()
    }
    window.addEventListener('keydown', focusOnSlash)
    return () => window.removeEventListener('keydown', focusOnSlash)
  }, [hasShortcut])

  const select = (symbol: string) => {
    setText('')
    setOpen(false)
    input.current?.blur()
    onSelect(symbol)
  }

  const onKeyDown = (event: KeyboardEvent) => {
    // Enter and the arrows also confirm text in input methods, such as for Hindi
    if (event.nativeEvent.isComposing) return
    if (event.key === 'Escape') {
      if (isShown) setOpen(false)
      else input.current?.blur()
    } else if (event.key === 'Enter') {
      const stock = results[active]
      if (stock) select(stock.symbol)
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      setOpen(true)
      if (results.length === 0) return
      const step = event.key === 'ArrowDown' ? 1 : -1
      setActive((active + step + results.length) % results.length)
    }
  }

  return (
    <div
      role="search"
      className={cn('relative', className)}
      onBlur={({ currentTarget, relatedTarget }) => {
        if (!currentTarget.contains(relatedTarget)) setOpen(false)
      }}
    >
      <div className="flex h-10 items-center gap-2.5 rounded-lg border bg-card px-3 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
        <SearchIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        <input
          ref={input}
          type="text"
          role="combobox"
          aria-label={label}
          aria-autocomplete="list"
          aria-expanded={isShown}
          aria-controls={`${id}-list`}
          aria-activedescendant={results[active] && `${id}-${active}`}
          autoComplete="off"
          spellCheck={false}
          placeholder={`${label}, e.g. ${onlyMarket ? examples[onlyMarket] : 'TCS or AAPL'}`}
          className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground md:text-sm"
          value={text}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          onChange={(event) => {
            setText(event.target.value)
            setActive(0)
            setOpen(true)
          }}
        />
        {hasShortcut && (
          <kbd
            aria-hidden
            className="hidden rounded border border-input px-1.5 font-mono text-2xs text-muted-foreground md:block"
          >
            /
          </kbd>
        )}
      </div>

      <div
        hidden={!isShown}
        className="absolute inset-x-0 top-full z-40 mt-1.5 overflow-hidden rounded-lg border bg-popover p-1 text-popover-foreground shadow-lg"
      >
        <ul id={`${id}-list`} role="listbox" aria-label="Stocks">
          {results.map((stock, i) => (
            <li
              key={stock.symbol}
              id={`${id}-${i}`}
              role="option"
              aria-selected={i === active}
              className="flex h-10 cursor-pointer items-center justify-between gap-4 rounded-md px-2.5 text-sm aria-selected:bg-accent"
              onPointerMove={() => setActive(i)}
              // Keeps the focus in the input, so the list doesn't close before the click
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => select(stock.symbol)}
            >
              <span className="truncate">{stock.name}</span>
              <span className="shrink-0 font-mono text-xs text-muted-foreground">
                {stock.symbol}
              </span>
            </li>
          ))}
        </ul>
        {isLoading && (
          <div className="grid gap-1" aria-label="Loading stocks">
            {[0, 1, 2].map((row) => (
              <Skeleton key={row} className="h-10" />
            ))}
          </div>
        )}
        {hasFailed && (
          <div role="alert" className="flex items-center justify-between gap-3 px-2.5 py-1 text-sm">
            {stocks.length > 0 ? "Couldn't load every stock" : "Couldn't load the stocks"}
            <Button
              variant="outline"
              onClick={() => {
                input.current?.focus()
                for (const query of queries) if (query.isError) void query.refetch()
              }}
            >
              Try again
            </Button>
          </div>
        )}
        {isShown && !isLoading && !hasFailed && results.length === 0 && (
          <p role="status" className="px-2.5 py-2 text-sm text-muted-foreground">
            No stock matches “{text.trim()}”
          </p>
        )}
      </div>
    </div>
  )
}
