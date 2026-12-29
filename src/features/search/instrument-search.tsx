import { useQueries } from '@tanstack/react-query'
import { SearchIcon } from 'lucide-react'
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'

import { instrumentsQuery } from '@/data/queries/instruments'
import { rankedQuery } from '@/data/queries/suggestions'
import { typeLabel, typeWords, type CoveredType } from '@/lib/market/instruments'
import { searchInstruments } from '@/lib/market/search'
import { MOST_OF_TYPE, MOST_SUGGESTED, suggestInstruments } from '@/lib/market/suggestions'
import {
  marketSchema,
  type Instrument,
  type InstrumentType,
  type Market,
} from '@/lib/schemas/market-data'
import { Button } from '@/ui-lib/primitives/button'
import { Skeleton } from '@/ui-lib/primitives/skeleton'
import { cn } from '@/ui-lib/utils'

const examples: Record<Market, Record<CoveredType, string>> = {
  IN: { stock: 'TCS', index: 'NIFTY 50', etf: 'ITBEES', trust: 'EMBASSY' },
  US: { stock: 'AAPL', index: 'S&P 500', etf: 'SPY', trust: 'PLD' },
}
const onlyStocks: CoveredType[] = ['stock']

/** Headings of `h-7` and rows of `h-10`, in the spacing of the page or the top bar. */
const suggestedHeight = (types: number) =>
  `calc(var(--spacing) * ${types * 7 + Math.min(types * MOST_OF_TYPE, MOST_SUGGESTED) * 10})`

/** Says what the suggestions of a type are, and how they were picked. */
function headingOf(type: InstrumentType, market: Market) {
  const place = market === 'IN' ? 'in India' : 'in the US'
  switch (type) {
    case 'stock':
      return `Largest ${market === 'IN' ? 'Indian' : 'US'} companies by market value`
    case 'index':
      return `Main indices ${place}`
    case 'etf':
      return `Most traded ETFs ${place}`
    case 'trust':
      return `Most traded ${market === 'US' ? 'REITs' : typeWords.trust.many} ${place}`
  }
}

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))

/**
 * Finds instruments from both markets, or from one with `onlyMarket`. Stocks only, unless
 * `types` says more. Suggests the top ones of the selected market until something is typed.
 */
export function InstrumentSearch({
  market,
  types = onlyStocks,
  onSelect,
  label = 'Search stocks',
  exclude,
  onlyMarket,
  hasShortcut = false,
  className,
}: {
  /** Suggestions are from this one. Listed first when two results match equally well. */
  market: Market
  /** Only list types that `onSelect` has a place for. Equal matches are in this order. */
  types?: CoveredType[]
  onSelect: (symbol: string, type: InstrumentType) => void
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
  /** The highlighted row, or -1 for none */
  const [active, setActive] = useState(-1)

  // Not a suspense query: the input has to stay usable while the list loads
  const listQueries = useQueries({
    queries: types.flatMap((type) =>
      (onlyMarket ? [onlyMarket] : marketSchema.options).map((option) => ({
        ...instrumentsQuery(option, type),
        enabled: isOpen,
      })),
    ),
  })
  const isSuggesting = text.trim() === ''
  const suggestedMarket = onlyMarket ?? market
  const rankedQueries = useQueries({
    queries: types.map((type) => ({
      ...rankedQuery(suggestedMarket, type),
      enabled: isOpen && isSuggesting,
    })),
  })
  const queries = isSuggesting ? rankedQueries : listQueries
  const loaded = listQueries.flatMap(({ data }): Instrument[] => data ?? [])
  const offered = exclude ? loaded.filter(({ symbol }) => !exclude.includes(symbol)) : loaded
  const hasFailed = queries.some(({ isError }) => isError)
  const isLoading = queries.some(({ isPending }) => isPending) && !hasFailed

  // With one type there is nothing to tell apart
  const isMixed = types.length > 1
  const words = typeWords[types[0]!]
  // Two are enough, and more wouldn't fit
  const example = types
    .slice(0, 2)
    .map((type) => examples[onlyMarket ?? market][type])
    .join(' or ')
  const groups =
    isOpen && isSuggesting && !isLoading
      ? suggestInstruments(
          rankedQueries.map(({ data }) => data ?? []),
          exclude,
        )
      : []
  // Without suggestions, such as when all are chosen already, there is nothing to open
  const isShown = isOpen && (!isSuggesting || isLoading || hasFailed || groups.length > 0)
  const found =
    isOpen && !isSuggesting && !isLoading ? searchInstruments(offered, text, market) : []
  const results = isSuggesting ? groups.flat() : found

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

  const close = () => {
    setOpen(false)
    if (isSuggesting) setActive(-1)
  }

  const select = ({ symbol, type }: Instrument) => {
    setText('')
    setActive(-1)
    setOpen(false)
    input.current?.blur()
    onSelect(symbol, type)
  }

  const onKeyDown = (event: KeyboardEvent) => {
    // Enter and the arrows also confirm text in input methods, such as for Hindi
    if (event.nativeEvent.isComposing) return
    if (event.key === 'Escape') {
      if (isShown) close()
      else input.current?.blur()
    } else if (event.key === 'Enter') {
      const instrument = results[active]
      if (instrument) select(instrument)
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      setOpen(true)
      if (results.length === 0) return
      const next = event.key === 'ArrowDown' ? active + 1 : Math.max(active, 0) - 1
      setActive((next + results.length) % results.length)
    }
  }

  const optionOf = (instrument: Instrument) => {
    const i = results.indexOf(instrument)
    return (
      <li
        key={instrument.symbol}
        id={`${id}-${i}`}
        role="option"
        aria-selected={i === active}
        className="flex h-10 cursor-pointer items-center justify-between gap-4 rounded-md px-2.5 text-sm aria-selected:bg-accent"
        onPointerMove={() => setActive(i)}
        // Keeps the focus in the input, so the list doesn't close before the click
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => select(instrument)}
      >
        <span className="truncate">{instrument.name}</span>
        <span className="flex shrink-0 items-center gap-2.5 text-xs text-muted-foreground">
          {isMixed && (
            <span className="rounded border border-muted-foreground/40 px-1.5 py-0.5 text-2xs">
              {typeLabel(instrument)}
            </span>
          )}
          <span className="font-mono">{instrument.symbol}</span>
        </span>
      </li>
    )
  }

  return (
    <div
      role="search"
      className={cn('relative', className)}
      onBlur={({ currentTarget, relatedTarget }) => {
        if (!currentTarget.contains(relatedTarget)) close()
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
          placeholder={`${label}, e.g. ${example}`}
          className="min-w-0 flex-1 bg-transparent text-base text-ellipsis outline-none placeholder:text-muted-foreground md:text-sm"
          value={text}
          onFocus={() => setOpen(true)}
          // Opens it again after Escape, while the focus is still here
          onClick={() => setOpen(true)}
          onKeyDown={onKeyDown}
          onChange={(event) => {
            setText(event.target.value)
            // Enter takes the best match, but never a suggestion that wasn't chosen
            setActive(event.target.value.trim() ? 0 : -1)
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
        className="absolute inset-x-0 top-full z-40 mt-1.5 overflow-hidden rounded-lg border floating p-1 shadow-xl lg:min-w-88"
      >
        <ul
          id={`${id}-list`}
          role="listbox"
          aria-label={isSuggesting ? 'Suggestions' : isMixed ? 'Results' : words.many}
          // A pointer that only passed over the suggestions hasn't chosen one for Enter
          onPointerLeave={() => isSuggesting && setActive(-1)}
        >
          {found.map(optionOf)}
          {groups.map((group) => {
            const { type } = group[0]!
            return (
              <li key={type} role="none">
                <ul role="group" aria-labelledby={`${id}-${type}`}>
                  <li
                    id={`${id}-${type}`}
                    role="presentation"
                    // Grows if the text needs a second line, such as with large text
                    className="flex min-h-7 items-end px-2.5 py-1 text-xs text-muted-foreground"
                    onMouseDown={(event) => event.preventDefault()}
                  >
                    {headingOf(type, suggestedMarket)}
                  </li>
                  {group.map(optionOf)}
                </ul>
              </li>
            )
          })}
        </ul>
        {isLoading && (
          <div
            className="grid gap-1"
            aria-label={isMixed ? 'Loading the list' : `Loading ${words.noun}s`}
          >
            {isSuggesting ? (
              // As tall as the suggestions: a heading for each type, and the rows
              <Skeleton style={{ height: suggestedHeight(types.length) }} />
            ) : (
              [0, 1, 2].map((row) => <Skeleton key={row} className="h-10" />)
            )}
          </div>
        )}
        {hasFailed && (
          <div role="alert" className="flex items-center justify-between gap-3 px-2.5 py-1 text-sm">
            {isSuggesting
              ? "Couldn't load all suggestions"
              : isMixed
                ? "Couldn't load the whole list"
                : loaded.length > 0
                  ? `Couldn't load every ${words.noun}`
                  : `Couldn't load the ${words.noun}s`}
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
        {isShown && !isSuggesting && !isLoading && !hasFailed && results.length === 0 && (
          <p role="status" className="px-2.5 py-2 text-sm text-muted-foreground">
            {isMixed ? 'Nothing' : `No ${words.noun}`} matches “{text.trim()}”
          </p>
        )}
      </div>
    </div>
  )
}
