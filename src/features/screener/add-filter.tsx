import { ChevronDownIcon, PlusIcon } from 'lucide-react'
import { useState } from 'react'

import type { Market } from '@/lib/schemas/market-data'
import {
  filterRules,
  kindsOf,
  type FilterKind,
  type Group,
  type ScreenedType,
} from '@/lib/screener/filters'
import { filterNames, groupName } from '@/lib/screener/words'
import { Button } from '@/ui-lib/primitives/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/ui-lib/primitives/popover'

import { filterWords, groupTexts, holdingHelp, nounOf } from './wording'

const groups = [
  { id: 'company', title: 'The company' },
  { id: 'fund', title: 'The fund' },
  { id: 'payout', title: 'The payouts' },
  { id: 'price', title: 'The price' },
] as const

const menu =
  'max-h-(--radix-popover-content-available-height) max-w-[calc(100vw-1rem)] overflow-y-auto'

/** Lists the filters that aren't used yet. */
export function AddFilter({
  type,
  used,
  onAdd,
}: {
  type: ScreenedType
  used: FilterKind[]
  onAdd: (kind: FilterKind) => void
}) {
  const [isOpen, setOpen] = useState(false)
  const kinds = kindsOf[type]
  const shown = groups.filter(({ id }) => kinds.some((kind) => filterRules[kind].group === id))
  return (
    <Popover open={isOpen} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline">
          <PlusIcon />
          Add filter
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" aria-label="Filters" collisionPadding={8} className={menu}>
        {shown.map(({ id, title }) => (
          <div key={id} role="group" aria-label={title}>
            <p className="px-2 pb-1 text-xs text-muted-foreground">{title}</p>
            {kinds
              .filter((kind) => filterRules[kind].group === id && !used.includes(kind))
              .map((kind) => (
                <button
                  key={kind}
                  type="button"
                  aria-label={filterNames[kind]}
                  className="grid w-full rounded-md px-2 py-1.5 text-left outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
                  onClick={() => {
                    onAdd(kind)
                    setOpen(false)
                  }}
                >
                  <span className="font-medium">{filterNames[kind]}</span>
                  <span className="text-xs text-muted-foreground">{filterWords[kind].help}</span>
                </button>
              ))}
          </div>
        ))}
      </PopoverContent>
    </Popover>
  )
}

/** Chooses one or more sectors, or kinds of ETFs or trusts. None means all. */
export function GroupMenu({
  type,
  market,
  groups: options,
  chosen,
  onChange,
}: {
  type: ScreenedType
  market: Market
  /** The groups of the market and how many are in each */
  groups: [group: Group, count: number][]
  chosen: Group[]
  onChange: (groups: Group[]) => void
}) {
  const noun = nounOf(type, market)
  const { groups: name, about } = groupTexts[type]
  const [first] = chosen
  const text =
    chosen.length > 1 ? `${chosen.length} ${name}` : first ? groupName(first) : `All ${name}`
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" className="max-w-full">
          <span className="truncate">{text}</span>
          <ChevronDownIcon />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        aria-label={`Choose ${name}`}
        collisionPadding={8}
        className={menu}
      >
        {about && <p className="text-xs text-muted-foreground">{about}</p>}
        {options.map(([group, count]) => (
          <label key={group} className="flex cursor-pointer items-center gap-2 py-0.5">
            <input
              type="checkbox"
              className="size-4 accent-primary"
              checked={chosen.includes(group)}
              onChange={({ target }) =>
                onChange(
                  target.checked ? [...chosen, group] : chosen.filter((other) => other !== group),
                )
              }
            />
            <span className="grid flex-1">
              {groupName(group)}
              {group in holdingHelp && (
                <span className="text-xs text-muted-foreground">
                  {holdingHelp[group as keyof typeof holdingHelp]}
                </span>
              )}
            </span>
            <span className="text-xs text-muted-foreground">
              {count} {count === 1 ? noun : `${noun}s`}
            </span>
          </label>
        ))}
        {chosen.length > 0 && (
          <Button variant="ghost" size="sm" onClick={() => onChange([])}>
            All {name}
          </Button>
        )}
      </PopoverContent>
    </Popover>
  )
}
