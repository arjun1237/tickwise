import { explain } from '@/lib/glossary'
import { typeWords } from '@/lib/market/instruments'
import { screenedTypes, type ScreenedType } from '@/lib/screener/filters'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { Segmented } from '@/ui-lib/common/segmented'

const options = screenedTypes.map((value) => ({ value, label: typeWords[value].many }))

/** Chooses what to look for. Each type has its own filters, and they never share a list. */
export const TypeSwitch = ({
  type,
  onChange,
}: {
  type: ScreenedType
  onChange: (type: ScreenedType) => void
}) => (
  <div className="flex items-center gap-1.5">
    <Segmented label="What to look for" options={options} value={type} onChange={onChange} />
    <HelpTip terms={explain('share', 'etf', 'reit', 'invit')} />
  </div>
)
