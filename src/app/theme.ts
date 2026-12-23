import { PREFERENCES_KEY, usePreferences } from '@/stores/preferences'

function applyTheme() {
  const { theme, palette } = usePreferences.getState()
  const root = document.documentElement
  root.classList.toggle('dark', theme === 'dark')
  root.dataset.palette = palette
}

/** Keeps the attributes on <html> that theme.css depends on in step with the preferences. */
export function startThemeSync() {
  applyTheme()
  usePreferences.subscribe(applyTheme)
  // Follow changes made in other open tabs
  window.addEventListener('storage', (event) => {
    if (event.key === PREFERENCES_KEY) void usePreferences.persist.rehydrate()
  })
}
