import { XIcon } from 'lucide-react'

import { explain } from '@/lib/glossary'
import type { Market } from '@/lib/schemas/market-data'
import {
  filterRules,
  isOpen,
  type Filter,
  type FilterEffect,
  type Measured,
  type ScreenedType,
} from '@/lib/screener/filters'
import { filterNames, missingReasons } from '@/lib/screener/words'
import { usePreferences } from '@/stores/preferences'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { Segmented } from '@/ui-lib/common/segmented'
import { Button } from '@/ui-lib/primitives/button'

import { LimitInput } from './limit-input'
import { ValueStrip } from './value-strip'
import { filterWords, typeTexts } from './wording'

const sides = [
  { value: 'above', label: 'Above its signal' },
  { value: 'below', label: 'Below its signal' },
] as const

/** One filter with its limits, what is usual in the market, and what it does to the result. */
export function FilterRow({
  filter,
  effect: { passing, without, missing },
  found,
  type,
  all,
  market,
  onChange,
  onRemove,
}: {
  filter: Filter
  effect: FilterEffect
  /** How many pass all filters */
  found: number
  type: ScreenedType
  /** Everything of this type in the market */
  all: Measured[]
  market: Market
  onChange: (filter: Filter) => void
  onRemove: () => void
}) {
  const { kind, min, max } = filter
  const level = usePreferences((state) => state.level)
  const { help, terms } = filterWords[kind]
  const name = filterNames[kind]
  const { noun } = typeTexts[type]
  const change = (limits: { min?: number; max?: number }) => {
    const next = { min, max, ...limits }
    onChange({
      kind,
      ...(next.min !== undefined && { min: next.min }),
      ...(next.max !== undefined && { max: next.max }),
    })
  }
  const isReversed = min !== undefined && max !== undefined && min > max
  return (
    <li aria-label={name} className="grid gap-2 px-4 py-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <h3 className="font-medium">{name}</h3>
          {terms.length > 0 && <HelpTip terms={explain(...terms)} />}
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Remove filter: ${name}`}
          className="-my-1 -mr-2"
          onClick={onRemove}
        >
          <XIcon />
        </Button>
      </div>
      {level === 'beginner' && <p className="-mt-1.5 text-xs text-muted-foreground">{help}</p>}
      {filterRules[kind].unit === 'side' ? (
        <Segmented
          label={name}
          options={sides}
          value={min === undefined ? 'below' : 'above'}
          tone="neutral"
          className="justify-self-start"
          onChange={(side) => onChange(side === 'above' ? { kind, min: 0 } : { kind, max: 0 })}
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2">
            <LimitInput
              {...{ kind, market }}
              side="at least"
              limit={min}
              onChange={(limit) => change({ min: limit })}
            />
            <LimitInput
              {...{ kind, market }}
              side="at most"
              limit={max}
              onChange={(limit) => change({ max: limit })}
            />
          </div>
          <ValueStrip {...{ filter, all, market }} />
        </>
      )}
      <p className="text-xs text-secondary-foreground">
        {isReversed ? (
          <span className="text-warning">
            “At least” is higher than “at most”, so no {noun} can pass.
          </span>
        ) : isOpen(filter) ? (
          `No limit yet, so every ${noun} passes.`
        ) : (
          <>
            {passing} of {all.length} pass.
            {without > found && ` Without this filter, ${without} would match instead of ${found}.`}
          </>
        )}
      </p>
      {missing.length > 0 && (
        <p className="text-xs text-muted-foreground">
          Left out without this figure: {missing.map((instrument) => instrument.name).join(', ')}
          {missingReasons[kind] && `. Possible reason: ${missingReasons[kind]}`}.
        </p>
      )}
    </li>
  )
}
