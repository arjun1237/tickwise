import { cn } from 'cn'
import { ToggleGroup } from 'radix-ui'

interface SegmentedProps<T extends string> {
  /** Read out by screen readers */
  label: string
  /** The description goes in small text under the label. */
  options: readonly { value: T; label: string; description?: string }[]
  value: T
  onChange: (value: T) => void
  /** `neutral` is quieter, for a choice that shouldn't stand out. */
  tone?: 'accent' | 'neutral'
  className?: string
}

/** A row of buttons where exactly one is selected, such as Day / Month / Year. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  tone = 'accent',
  className,
}: SegmentedProps<T>) {
  return (
    <ToggleGroup.Root
      type="single"
      aria-label={label}
      value={value}
      onValueChange={(next) => {
        // Radix sends '' when the selected option is clicked again
        const option = options.find((item) => item.value === next)
        if (option) onChange(option.value)
      }}
      className={cn('inline-flex gap-0.5 rounded-lg border bg-card p-[3px]', className)}
    >
      {options.map((option) => (
        <ToggleGroup.Item
          key={option.value}
          value={option.value}
          className={cn(
            'min-h-8 rounded-md px-2 text-xs font-semibold whitespace-nowrap text-secondary-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring sm:px-3',
            tone === 'accent'
              ? 'data-[state=on]:bg-primary data-[state=on]:text-primary-foreground'
              : 'data-[state=on]:bg-input data-[state=on]:text-foreground',
            option.description && 'py-1.5 text-left text-sm sm:px-4',
          )}
        >
          {option.label}
          {option.description && (
            <span className="block text-xs font-normal whitespace-normal">
              {option.description}
            </span>
          )}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  )
}
