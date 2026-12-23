import { MoonIcon, SunIcon } from 'lucide-react'

import { usePreferences } from '@/stores/preferences'
import { Button } from '@/ui-lib/primitives/button'

export function ThemeToggle() {
  const theme = usePreferences((state) => state.theme)
  const setTheme = usePreferences((state) => state.setTheme)
  const next = theme === 'dark' ? 'light' : 'dark'
  const label = `Switch to ${next} theme`

  return (
    <Button
      variant="outline"
      size="icon-lg"
      aria-label={label}
      title={label}
      onClick={() => setTheme(next)}
    >
      {next === 'light' ? <SunIcon /> : <MoonIcon />}
    </Button>
  )
}
