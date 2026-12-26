import { formatRatio, formatShare } from '@/lib/format/numbers'
import { explain } from '@/lib/glossary'
import { parseSymbol } from '@/lib/market/symbols'
import { limits, spans, type ChosenPe, type KnownPe, type Span } from '@/lib/valuation/what-if'
import { usePreferences } from '@/stores/preferences'
import { useWhatIfStore } from '@/stores/what-if'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { Segmented } from '@/ui-lib/common/segmented'
import { SliderField } from '@/ui-lib/common/slider-field'

import { peChoice } from './wording'

const spanOptions = spans.map((span) => ({ value: String(span), label: `${span} years` }))

export function EndPeSlider({
  value,
  chosen,
  known,
  onChange,
}: {
  value: number
  /** What the user chose, or nothing for the first of the known ones */
  chosen: ChosenPe | null
  known: KnownPe[]
  onChange: (chosen: ChosenPe) => void
}) {
  const level = usePreferences((state) => state.level)
  return (
    <SliderField
      label="P/E at the end"
      help={<HelpTip terms={explain('endPe', 'pe')} />}
      value={value}
      text={formatRatio(value)}
      {...limits.endPe}
      onChange={onChange}
      note={
        level === 'beginner'
          ? 'What people will then pay for each 1 of yearly profit. Nobody knows it, so try a low one too.'
          : undefined
      }
      choices={known.map(({ source, value: pe }) => ({
        label: peChoice(source, pe),
        isOn: (chosen ?? known[0]?.source) === source,
        onChoose: () => onChange(source),
      }))}
    />
  )
}

/** The return and the years, which are kept for every stock. */
export function DemandControls({
  symbol,
  onBeforeChange,
}: {
  symbol: string
  /** Runs first, so that the other assumptions can stay as they are */
  onBeforeChange?: () => void
}) {
  const { market } = parseSymbol(symbol)
  const { wanted, span, change } = useWhatIfStore()
  const level = usePreferences((state) => state.level)
  return (
    <>
      <SliderField
        label="Return you want"
        help={<HelpTip terms={explain('wantedReturn')} />}
        value={wanted[market]}
        text={`${formatShare(wanted[market])} a year`}
        {...limits.wanted}
        onChange={(value) => {
          onBeforeChange?.()
          change({ wanted: { ...wanted, [market]: value } })
        }}
        note={
          level === 'beginner'
            ? 'What makes the risk worth it to you. More than a safe deposit pays, as a share can fall.'
            : undefined
        }
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-medium">Look ahead</span>
        <Segmented
          label="Years to look ahead"
          options={spanOptions}
          value={String(span)}
          onChange={(value) => {
            onBeforeChange?.()
            change({ span: Number(value) as Span })
          }}
          tone="neutral"
        />
      </div>
    </>
  )
}
