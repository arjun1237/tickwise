import { type Palette, usePreferences } from '@/stores/preferences'
import { Segmented } from '@/ui-lib/common/segmented'

const options: { value: Palette; label: string }[] = [
  { value: 'green-red', label: 'Green / Red' },
  { value: 'blue-orange', label: 'Blue / Orange' },
]

export function PaletteSwitch() {
  const palette = usePreferences((state) => state.palette)
  const setPalette = usePreferences((state) => state.setPalette)

  return (
    <Segmented
      label="Colours for price moves"
      options={options}
      value={palette}
      onChange={setPalette}
    />
  )
}
