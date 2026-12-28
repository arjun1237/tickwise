import { ChevronDownIcon } from 'lucide-react'
import { useId } from 'react'

import { explain } from '@/lib/glossary'
import { indicators, isAvailable } from '@/lib/indicators/catalogue'
import { indicatorSchema, type IndicatorId } from '@/lib/schemas/chart'
import type { Timeframe } from '@/lib/schemas/market-data'
import { Button } from '@/ui-lib/primitives/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/ui-lib/primitives/popover'

/** Turns indicators on and off. */
export function IndicatorMenu({
  chosen,
  timeframe,
  hasVolume = true,
  onChange,
}: {
  chosen: IndicatorId[]
  timeframe: Timeframe
  /** False for an index. Leaves out what can't be worked out without volume. */
  hasVolume?: boolean
  onChange: (chosen: IndicatorId[]) => void
}) {
  const id = useId()
  const shown = chosen.filter((item) => isAvailable(item, timeframe, hasVolume)).length
  const offered = indicatorSchema.options.filter(
    (item) => hasVolume || !indicators[item].needsVolume,
  )
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline">
          Indicators{shown > 0 && ` (${shown})`}
          <ChevronDownIcon />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        aria-label="Indicators"
        className="max-h-(--radix-popover-content-available-height) w-80 gap-0 overflow-y-auto p-1"
      >
        {offered.map((item) => {
          const isUsable = isAvailable(item, timeframe)
          const { name, about, term } = indicators[item]
          const { full } = explain(term)[0]!
          return (
            <label
              key={item}
              className="flex gap-2.5 rounded-md px-2 py-1.5 hover:bg-accent has-disabled:opacity-60"
            >
              <input
                type="checkbox"
                className="mt-0.5 size-4 shrink-0 accent-primary"
                aria-describedby={`${id}-${item}`}
                disabled={!isUsable}
                checked={isUsable && chosen.includes(item)}
                onChange={({ target }) =>
                  onChange(
                    target.checked ? [...chosen, item] : chosen.filter((other) => other !== item),
                  )
                }
              />
              <span className="grid">
                {name}
                {full && <span className="text-xs text-secondary-foreground">{full}</span>}
                <span id={`${id}-${item}`} className="text-xs text-muted-foreground">
                  {about}
                </span>
              </span>
            </label>
          )
        })}
      </PopoverContent>
    </Popover>
  )
}
