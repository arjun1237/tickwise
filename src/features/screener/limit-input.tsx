import { useId, useState } from 'react'

import type { Market } from '@/lib/schemas/market-data'
import { filterRules, moneyUnits, type FilterKind } from '@/lib/screener/filters'
import { filterNames, limitToText, parseLimit } from '@/lib/screener/words'
import { cn } from '@/ui-lib/utils'

/** A box for the lowest or highest value. Empty for no limit. */
export function LimitInput({
  kind,
  side,
  limit,
  market,
  onChange,
}: {
  kind: FilterKind
  side: 'at least' | 'at most'
  limit: number | undefined
  market: Market
  onChange: (limit: number | undefined) => void
}) {
  const id = useId()
  /** What is being typed. Null while the box isn't used, as the limit is then the truth. */
  const [text, setText] = useState<string | null>(null)
  const saved = limit === undefined ? '' : limitToText(kind, limit, market)
  const isWrong = text !== null && parseLimit(kind, text, market) === null
  const { unit, isSigned } = filterRules[kind]
  const money = unit === 'money' ? moneyUnits[market] : null
  const unitName = money ? `in ${money.name}` : unit === 'percent' ? 'in percent' : ''
  return (
    <div className="grid min-w-0 content-start gap-1">
      <label htmlFor={id} className="text-xs text-muted-foreground">
        <span className="sr-only">{filterNames[kind]} </span>
        {side}
        <span className="sr-only"> {unitName}</span>
      </label>
      <span
        className={cn(
          'flex h-8 items-center gap-1 rounded-lg border border-input bg-inset px-2 focus-within:ring-2 focus-within:ring-ring',
          isWrong && 'border-destructive',
        )}
      >
        {money && (
          <span aria-hidden className="text-muted-foreground">
            {money.symbol}
          </span>
        )}
        <input
          id={id}
          inputMode={isSigned ? 'text' : 'decimal'}
          autoComplete="off"
          placeholder="any"
          aria-invalid={isWrong}
          aria-describedby={isWrong ? `${id}-error` : undefined}
          value={text ?? saved}
          onFocus={() => setText(saved)}
          // Something that can't be used goes back to the limit that counts
          onBlur={() => setText(null)}
          onChange={({ target }) => {
            setText(target.value)
            const next = parseLimit(kind, target.value, market)
            if (next !== null) onChange(next)
          }}
          className="w-full min-w-0 bg-transparent text-right font-mono text-base outline-none placeholder:text-muted-foreground sm:text-sm"
        />
        {unit === 'percent' && (
          <span aria-hidden className="text-muted-foreground">
            %
          </span>
        )}
        {money && (
          <span aria-hidden className="text-xs text-muted-foreground">
            {market === 'IN' ? 'Cr' : 'B'}
          </span>
        )}
      </span>
      {isWrong && (
        <p id={`${id}-error`} role="alert" className="text-xs text-destructive">
          {isSigned ? 'Enter a number.' : 'Enter a number, 0 or higher.'}
        </p>
      )}
    </div>
  )
}
