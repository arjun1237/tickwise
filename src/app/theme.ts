import { PREFERENCES_KEY, usePreferences } from '@/stores/preferences'

function applyTheme() {
  const { theme } = usePreferences.getState()
  document.documentElement.classList.toggle('dark', theme === 'dark')
}

/** Keeps the class on <html> that theme.css depends on in step with the saved theme. */
export function startThemeSync() {
  applyTheme()
  usePreferences.subscribe(applyTheme)
  // Follow changes made in other open tabs
  window.addEventListener('storage', (event) => {
    if (event.key === PREFERENCES_KEY) void usePreferences.persist.rehydrate()
  })
}
