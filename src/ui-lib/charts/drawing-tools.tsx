import {
  ChevronDownIcon,
  MoveIcon,
  PencilIcon,
  SlashIcon,
  Trash2Icon,
  Undo2Icon,
} from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { inkNames, type DrawingTool, type Ink, type NamedInk, type Stroke } from '@/lib/drawing'
import { Button } from '@/ui-lib/primitives/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/ui-lib/primitives/popover'

import { inkColour, inkName, useChartColors } from './colors'

const tools = [
  { value: null, label: 'Drag', name: 'Drag, without drawing', icon: MoveIcon },
  { value: 'line', label: 'Line', name: 'Draw: line', icon: SlashIcon },
  { value: 'scribble', label: 'Scribble', name: 'Draw: scribble', icon: PencilIcon },
] as const

const inks = Object.keys(inkNames) as NamedInk[]

/** Buttons to draw on a chart or stop drawing, change the colour, undo and clear. */
export function DrawingTools({
  tool,
  onToolChange,
  ink,
  onInkChange,
  strokes,
  onStrokesChange,
  hint = 'Press and move to draw. Choose Drag to stop.',
}: {
  /** Null for Drag, which leaves the pointer to the chart */
  tool: DrawingTool | null
  onToolChange: (tool: DrawingTool | null) => void
  ink: Ink
  onInkChange: (ink: Ink) => void
  strokes: Stroke[]
  onStrokesChange: (strokes: Stroke[]) => void
  /** Shown while a tool is chosen */
  hint?: ReactNode
}) {
  const isEmpty = strokes.length === 0
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <div
        role="group"
        aria-label="Draw on the chart"
        className="flex w-fit flex-wrap items-center rounded-lg border bg-card p-[3px] sm:gap-0.5"
      >
        {tools.map(({ value, label, name, icon: Icon }) => (
          <Button
            key={label}
            variant="ghost"
            aria-label={name}
            aria-pressed={tool === value}
            className="text-xs font-semibold text-secondary-foreground aria-pressed:bg-input aria-pressed:text-foreground max-sm:px-1.5"
            onClick={() => onToolChange(value)}
          >
            {/* The buttons don't fit on one line of a phone with them */}
            <Icon className="max-sm:hidden" />
            {label}
          </Button>
        ))}
        <InkMenu ink={ink} onChange={onInkChange} />
        <span aria-hidden className="mx-0.5 h-5 border-l" />
        <Button
          variant="ghost"
          size="icon"
          aria-label="Undo the last drawing"
          title="Undo"
          disabled={isEmpty}
          onClick={() => onStrokesChange(strokes.slice(0, -1))}
        >
          <Undo2Icon />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Clear all drawings"
          title="Clear"
          disabled={isEmpty}
          onClick={() => onStrokesChange([])}
        >
          <Trash2Icon />
        </Button>
      </div>
      {tool && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

function InkMenu({ ink, onChange }: { ink: Ink; onChange: (ink: Ink) => void }) {
  const [isOpen, setOpen] = useState(false)
  const colors = useChartColors()
  const current = inkColour(ink, colors)
  const isCustom = ink.startsWith('#')
  const name = isCustom ? 'your own' : inkName(ink as NamedInk, colors).toLowerCase()
  return (
    <Popover open={isOpen} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" aria-label={`Drawing colour: ${name}`} title="Colour">
          <Dot colour={current} />
          <ChevronDownIcon />
        </Button>
      </PopoverTrigger>
      <PopoverContent aria-label="Drawing colour" className="w-56 gap-1 p-1.5">
        {inks.map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={ink === value}
            className="flex items-center gap-2.5 rounded-md px-2 py-1.5 text-left outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring aria-pressed:bg-accent aria-pressed:font-semibold"
            onClick={() => {
              onChange(value)
              setOpen(false)
            }}
          >
            <Dot colour={inkColour(value, colors)} />
            {inkName(value, colors)}
          </button>
        ))}
        <label className="flex items-center gap-2.5 rounded-md border-t px-2 pt-2 pb-1 has-focus-visible:ring-2 has-focus-visible:ring-ring">
          <input
            type="color"
            className="h-7 w-10 cursor-pointer rounded border bg-card outline-none"
            value={current}
            onChange={({ target }) => onChange(target.value as Ink)}
          />
          <span className={isCustom ? 'font-semibold' : undefined}>Any other colour</span>
        </label>
        <p className="px-2 pb-1 text-xs text-muted-foreground">For what you draw next.</p>
      </PopoverContent>
    </Popover>
  )
}

const Dot = ({ colour }: { colour: string }) => (
  <span aria-hidden className="size-4 rounded-full border" style={{ backgroundColor: colour }} />
)
