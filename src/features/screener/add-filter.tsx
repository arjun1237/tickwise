import { ChevronDownIcon, PlusIcon } from 'lucide-react'
import { useState } from 'react'

import { filterKinds, filterRules, type FilterKind } from '@/lib/screener/filters'
import { filterNames } from '@/lib/screener/words'
import type { Sector } from '@/lib/schemas/market-data'
import { Button } from '@/ui-lib/primitives/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/ui-lib/primitives/popover'

import { filterWords } from './wording'

const groups = [
  { id: 'company', title: 'The company' },
  { id: 'price', title: 'The price' },
] as const

const menu =
  'max-h-(--radix-popover-content-available-height) max-w-[calc(100vw-1rem)] overflow-y-auto'

/** Lists the filters that aren't used yet. */
export function AddFilter({
  used,
  onAdd,
}: {
  used: FilterKind[]
  onAdd: (kind: FilterKind) => void
}) {
  const [isOpen, setOpen] = useState(false)
  return (
    <Popover open={isOpen} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline">
          <PlusIcon />
          Add filter
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" aria-label="Filters" collisionPadding={8} className={menu}>
        {groups.map(({ id, title }) => (
          <div key={id} role="group" aria-label={title}>
            <p className="px-2 pb-1 text-xs text-muted-foreground">{title}</p>
            {filterKinds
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

/** Chooses one or more sectors. None means all. */
export function SectorMenu({
  sectors,
  chosen,
  onChange,
}: {
  /** The sectors of the market with their number of stocks */
  sectors: [sector: Sector, count: number][]
  chosen: Sector[]
  onChange: (sectors: Sector[]) => void
}) {
  const text = chosen.length > 1 ? `${chosen.length} sectors` : (chosen[0] ?? 'All sectors')
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline">
          {text}
          <ChevronDownIcon />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" aria-label="Sectors" collisionPadding={8} className={menu}>
        {sectors.map(([sector, count]) => (
          <label key={sector} className="flex cursor-pointer items-center gap-2 py-0.5">
            <input
              type="checkbox"
              className="size-4 accent-primary"
              checked={chosen.includes(sector)}
              onChange={({ target }) =>
                onChange(
                  target.checked ? [...chosen, sector] : chosen.filter((other) => other !== sector),
                )
              }
            />
            <span className="flex-1">{sector}</span>
            <span className="text-xs text-muted-foreground">
              {count} {count === 1 ? 'stock' : 'stocks'}
            </span>
          </label>
        ))}
        {chosen.length > 0 && (
          <Button variant="ghost" size="sm" onClick={() => onChange([])}>
            All sectors
          </Button>
        )}
      </PopoverContent>
    </Popover>
  )
}
