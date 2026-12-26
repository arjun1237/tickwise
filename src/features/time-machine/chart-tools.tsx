import { PencilIcon, SlashIcon, Trash2Icon, Undo2Icon } from 'lucide-react'
import type { ReactNode } from 'react'

import { explain } from '@/lib/glossary'
import { chartTypeNames } from '@/lib/indicators/catalogue'
import type { Span } from '@/lib/practice/round'
import { chartTypeSchema } from '@/lib/schemas/chart'
import { usePracticeStore } from '@/stores/practice'
import type { DrawingTool, Stroke } from '@/ui-lib/charts/strokes'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { Segmented } from '@/ui-lib/common/segmented'
import { Button } from '@/ui-lib/primitives/button'

const chartTypes = chartTypeSchema.options.map((value) => ({ value, label: chartTypeNames[value] }))

const drawingTools = [
  { value: 'line', label: 'Line', icon: SlashIcon },
  { value: 'scribble', label: 'Scribble', icon: PencilIcon },
] as const

/** Chooses how the chart looks, and draws on it. */
export function ChartTools({
  span,
  indicatorMenu,
  tool,
  onToolChange,
  strokes,
  onStrokesChange,
}: {
  span: Span
  indicatorMenu: ReactNode
  tool: DrawingTool | null
  onToolChange: (tool: DrawingTool | null) => void
  strokes: Stroke[]
  onStrokesChange: (strokes: Stroke[]) => void
}) {
  const type = usePracticeStore((state) => state.types[span])
  const setType = usePracticeStore((state) => state.setType)
  const isEmpty = strokes.length === 0
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <div className="flex items-center gap-1.5">
        <Segmented
          label="Chart type"
          tone="neutral"
          options={chartTypes}
          value={type}
          onChange={(next) => setType(span, next)}
        />
        <HelpTip terms={explain('candle', 'line', 'heikinAshi')} />
      </div>
      <div className="flex items-center gap-1.5">
        {indicatorMenu}
        <HelpTip terms={explain('indicator')} />
      </div>
      <div role="group" aria-label="Draw on the chart" className="flex items-center gap-1">
        {drawingTools.map(({ value, label, icon: Icon }) => (
          <Button
            key={value}
            variant="outline"
            aria-label={`Draw: ${label.toLowerCase()}`}
            aria-pressed={tool === value}
            className="aria-pressed:border-primary aria-pressed:text-primary"
            onClick={() => onToolChange(tool === value ? null : value)}
          >
            <Icon />
            {label}
          </Button>
        ))}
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
    </div>
  )
}
