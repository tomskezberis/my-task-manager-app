/**
 * Light/dark theme. The choice is a per-device preference (like the display name), so it lives
 * in localStorage rather than on the shared board. index.html reads the same key before the
 * app loads so the page doesn't flash light before switching to dark.
 */
export type ThemePreference = 'light' | 'dark' | 'system'

export const THEME_KEY = 'my-tasks:theme'

const darkQuery = () => window.matchMedia('(prefers-color-scheme: dark)')

export function readThemePreference(): ThemePreference {
  try {
    const value = localStorage.getItem(THEME_KEY)
    return value === 'light' || value === 'dark' ? value : 'system'
  } catch {
    return 'system'
  }
}

export function writeThemePreference(preference: ThemePreference) {
  try {
    if (preference === 'system') localStorage.removeItem(THEME_KEY)
    else localStorage.setItem(THEME_KEY, preference)
  } catch {
    // Storage unavailable: the theme still applies for this visit.
  }
}

export function applyTheme(preference: ThemePreference) {
  const dark = preference === 'dark' || (preference === 'system' && darkQuery().matches)
  document.documentElement.classList.toggle('dark', dark)
}

/** While following the system theme, re-apply when the OS switches between light and dark. */
export function watchSystemTheme(onChange: () => void): () => void {
  const query = darkQuery()
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}
