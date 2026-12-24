import { CheckIcon, LinkIcon, PlusIcon, XIcon } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { MOST_COMPARED, suggestCompanies } from '@/lib/market/comparison'
import { parseSymbol } from '@/lib/market/symbols'
import type { Stock } from '@/lib/schemas/market-data'
import { Button } from '@/ui-lib/primitives/button'
import { Skeleton } from '@/ui-lib/primitives/skeleton'

import type { ComparedStock } from './compared'
import { LineKey } from './compared-stock'

const examples = [
  { title: 'IT services in India and the US', symbols: ['NSE:TCS', 'NSE:INFY', 'NYSE:ACN'] },
  { title: 'Big banks', symbols: ['NSE:HDFCBANK', 'NSE:ICICIBANK', 'NYSE:JPM'] },
  { title: 'US technology', symbols: ['NASDAQ:AAPL', 'NASDAQ:MSFT', 'NASDAQ:NVDA'] },
]

export function PickerSkeleton() {
  return <Skeleton className="h-32 rounded-xl" />
}

/** The chosen stocks, with ways to add, remove and share them. */
export function Picker({
  compared,
  unknown,
  stocks,
  onChange,
  search,
}: {
  compared: ComparedStock[]
  /** Symbols from the address that Tickwise doesn't cover */
  unknown: string[]
  stocks: Stock[]
  onChange: (symbols: string[]) => void
  search: ReactNode
}) {
  const symbols = compared.map(({ stock }) => stock.symbol)
  const isFull = compared.length === MOST_COMPARED
  const suggestions = isFull
    ? []
    : suggestCompanies(
        compared.map(({ stock }) => stock),
        stocks,
      )
  return (
    <section
      aria-label="Stocks to compare"
      className="grid grid-cols-1 gap-3 rounded-xl border bg-card p-4 text-sm"
    >
      {compared.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {compared.map(({ stock, slot }) => (
            <li
              key={stock.symbol}
              className="flex min-w-0 items-center gap-2 rounded-lg border bg-inset py-1 pr-1 pl-3"
            >
              <LineKey slot={slot} />
              <span className="truncate font-medium">{stock.name}</span>
              <span className="font-mono text-xs text-muted-foreground">
                {parseSymbol(stock.symbol).prefix}
              </span>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Remove ${stock.name}`}
                onClick={() => onChange(symbols.filter((symbol) => symbol !== stock.symbol))}
              >
                <XIcon />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-center gap-3">
        {isFull ? (
          <p className="text-muted-foreground">
            {MOST_COMPARED} stocks is the most. Remove one to add another.
          </p>
        ) : (
          search
        )}
        {compared.length > 0 && <ShareButton key={symbols.join()} />}
      </div>
      {unknown.length > 0 && (
        <p role="status" className="text-warning">
          Tickwise doesn&apos;t cover {unknown.join(', ')}, so it is left out.
        </p>
      )}
      {suggestions.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs text-muted-foreground">Also in {compared[0]!.stock.sector}:</p>
          {suggestions.map(({ symbol, name }) => (
            <Button
              key={symbol}
              variant="outline"
              size="sm"
              aria-label={`Add ${name}`}
              onClick={() => onChange([...symbols, symbol])}
            >
              <PlusIcon />
              {name}
            </Button>
          ))}
        </div>
      )}
      {compared.length === 0 && (
        <div className="grid gap-2">
          <p className="text-secondary-foreground">
            Add 2 to {MOST_COMPARED} stocks from India, the US or both, or start with an example:
          </p>
          <div className="flex flex-wrap gap-2">
            {examples.map((example) => (
              <Button
                key={example.title}
                variant="outline"
                onClick={() => onChange(example.symbols)}
              >
                {example.title}
              </Button>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}

const shareTexts = { ready: 'Copy link', copied: 'Link copied', failed: "Couldn't copy" }

/** The address holds the whole comparison, so copying it is enough. */
function ShareButton() {
  const [state, setState] = useState<keyof typeof shareTexts>('ready')
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setState('copied')
    } catch {
      setState('failed')
    }
  }
  return (
    <Button variant="outline" size="lg" onClick={() => void copy()}>
      {state === 'copied' ? <CheckIcon /> : <LinkIcon />}
      <span aria-live="polite">{shareTexts[state]}</span>
    </Button>
  )
}
