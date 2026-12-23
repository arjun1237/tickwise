import { usePreferences } from '@/stores/preferences'
import { Segmented } from '@/ui-lib/common/segmented'

const options = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'pro', label: 'Pro' },
] as const

export function LevelSwitch() {
  const level = usePreferences((state) => state.level)
  const setLevel = usePreferences((state) => state.setLevel)
  return <Segmented label="Experience level" options={options} value={level} onChange={setLevel} />
}
