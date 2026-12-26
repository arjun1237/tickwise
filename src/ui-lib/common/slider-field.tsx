import { useId, type ReactNode } from 'react'

import { Button } from '@/ui-lib/primitives/button'

interface SliderFieldProps {
  label: string
  /** A help button for the label */
  help?: ReactNode
  /** Can lie outside the limits. The handle then stays at the end. */
  value: number
  /** The value in words, such as `+10.5% a year` */
  text: string
  min: number
  max: number
  step: number
  onChange: (value: number) => void
  /** What the figure means, for beginners */
  note?: string
  /** Useful values to jump to */
  choices?: { label: string; isOn: boolean; onChoose: () => void }[]
}

/** A slider with its value beside the label, and buttons for values that make sense. */
export function SliderField({
  label,
  help,
  value,
  text,
  min,
  max,
  step,
  onChange,
  note,
  choices = [],
}: SliderFieldProps) {
  const id = useId()
  return (
    <div role="group" aria-labelledby={id} className="grid gap-1">
      <div className="flex flex-wrap items-center gap-x-1.5">
        <label id={id} htmlFor={`${id}-slider`} className="text-sm font-medium">
          {label}
        </label>
        {help}
        <output
          htmlFor={`${id}-slider`}
          aria-live="off"
          className="ml-auto font-mono font-semibold"
        >
          {text}
        </output>
      </div>
      <input
        id={`${id}-slider`}
        type="range"
        aria-valuetext={text}
        aria-describedby={note ? `${id}-note` : undefined}
        min={min}
        max={max}
        step={step}
        value={Math.min(max, Math.max(min, value))}
        onChange={({ target }) => onChange(Number(target.value))}
        className="h-7 w-full cursor-pointer rounded-md accent-primary outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
      {choices.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {choices.map((choice) => (
            <Button
              key={choice.label}
              variant="outline"
              size="sm"
              aria-pressed={choice.isOn}
              onClick={choice.onChoose}
              className="font-normal text-secondary-foreground aria-pressed:border-primary aria-pressed:text-foreground dark:aria-pressed:border-primary"
            >
              {choice.label}
            </Button>
          ))}
        </div>
      )}
      {note && (
        <p id={`${id}-note`} className="text-xs text-muted-foreground">
          {note}
        </p>
      )}
    </div>
  )
}
