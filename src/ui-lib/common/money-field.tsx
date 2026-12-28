import { useId, useState } from 'react'

/** A field for an amount of money. Shows it with commas, except while it is being typed. */
export function MoneyField({
  label,
  value,
  sign,
  locale,
  parse,
  onChange,
}: {
  label: string
  /** Null while the field is empty */
  value: number | null
  /** Of the currency, such as "$" */
  sign: string
  /** Where the commas go */
  locale: string
  /** Null for a text that isn't an amount */
  parse: (text: string) => number | null
  onChange: (value: number | null) => void
}) {
  const id = useId()
  const grouped = value === null ? '' : value.toLocaleString(locale)
  // What is being typed, until the field is left. Then the saved amount shows, with commas.
  const [draft, setDraft] = useState<string | null>(null)
  const isWrong = draft !== null && draft.trim() !== '' && parse(draft) === null
  return (
    <div className="grid content-start gap-1">
      <label htmlFor={id} className="text-xs text-muted-foreground">
        {label}
      </label>
      <div className="flex items-center gap-1.5 rounded-lg border border-input bg-inset px-3 focus-within:ring-2 focus-within:ring-ring">
        <span aria-hidden className="text-muted-foreground">
          {sign}
        </span>
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          aria-invalid={isWrong}
          aria-describedby={isWrong ? `${id}-error` : undefined}
          value={draft ?? grouped}
          onChange={({ target }) => {
            setDraft(target.value)
            onChange(parse(target.value))
          }}
          onBlur={() => setDraft(null)}
          className="h-9 w-full min-w-0 bg-transparent font-mono outline-none"
        />
      </div>
      {isWrong && (
        <p id={`${id}-error`} className="text-xs text-destructive">
          Enter a number above 0.
        </p>
      )}
    </div>
  )
}
