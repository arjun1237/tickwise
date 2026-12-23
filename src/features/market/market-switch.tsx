import type { Market } from '@/lib/schemas/market-data'
import { Segmented } from '@/ui-lib/common/segmented'

const options = [
  { value: 'IN', label: 'India' },
  { value: 'US', label: 'US' },
] as const

export function MarketSwitch({
  market,
  onChange,
}: {
  market: Market
  onChange: (market: Market) => void
}) {
  return (
    <Segmented label="Market" tone="neutral" options={options} value={market} onChange={onChange} />
  )
}
