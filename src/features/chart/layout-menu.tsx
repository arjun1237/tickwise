import { ChevronDownIcon, Trash2Icon } from 'lucide-react'
import { useId, useState } from 'react'

import { deleteLayout, saveLayout, useLayouts } from '@/data/storage/layouts'
import type { ChartSetup } from '@/lib/schemas/chart'
import { Button } from '@/ui-lib/primitives/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/ui-lib/primitives/popover'

/** Saves the chart's timeframe, type and indicators under a name, to use them again. */
export function LayoutMenu({
  setup,
  onApply,
}: {
  setup: ChartSetup
  onApply: (setup: ChartSetup) => void
}) {
  const id = useId()
  const layouts = useLayouts() ?? []
  const [isOpen, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [hasFailed, setFailed] = useState(false)

  const trimmed = name.trim()
  const isReplacing = layouts.some((layout) => layout.name === trimmed)

  const change = async (action: () => Promise<unknown>) => {
    try {
      await action()
      setFailed(false)
      return true
    } catch {
      setFailed(true)
      return false
    }
  }

  return (
    <Popover open={isOpen} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline">
          Layouts
          <ChevronDownIcon />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" aria-label="Layouts">
        {layouts.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Save this timeframe, chart type and set of indicators to use them again on any stock.
          </p>
        ) : (
          <ul className="-m-1 max-h-60 overflow-y-auto">
            {layouts.map((layout) => (
              <li key={layout.name} className="flex items-center rounded-md hover:bg-accent">
                <button
                  type="button"
                  className="min-w-0 flex-1 truncate rounded-md px-2 py-1.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  onClick={() => {
                    onApply(layout.setup)
                    setOpen(false)
                  }}
                >
                  {layout.name}
                </button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Delete layout: ${layout.name}`}
                  onClick={() => void change(() => deleteLayout(layout.name))}
                >
                  <Trash2Icon />
                </Button>
              </li>
            ))}
          </ul>
        )}
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            if (!trimmed) return
            void change(() => saveLayout(trimmed, setup)).then((saved) => saved && setName(''))
          }}
        >
          <label htmlFor={id} className="sr-only">
            Layout name
          </label>
          <input
            id={id}
            value={name}
            maxLength={40}
            placeholder="Layout name"
            autoComplete="off"
            className="h-8 min-w-0 flex-1 rounded-lg border border-input bg-background px-2.5 outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
            onChange={({ target }) => setName(target.value)}
          />
          <Button type="submit" disabled={!trimmed}>
            {isReplacing ? 'Replace' : 'Save'}
          </Button>
        </form>
        {hasFailed && (
          <p role="alert" className="text-xs text-destructive">
            This browser didn&apos;t save the change. Try again.
          </p>
        )}
      </PopoverContent>
    </Popover>
  )
}
