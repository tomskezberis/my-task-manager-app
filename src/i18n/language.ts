import type { Language } from './translations'

/** Per-device language choice, like the theme. Not stored on the shared board. */
export const LANGUAGE_KEY = 'my-tasks:language'

export function readLanguage(): Language {
  try {
    return localStorage.getItem(LANGUAGE_KEY) === 'lv' ? 'lv' : 'en'
  } catch {
    return 'en'
  }
}

export function writeLanguage(language: Language) {
  try {
    if (language === 'en') localStorage.removeItem(LANGUAGE_KEY)
    else localStorage.setItem(LANGUAGE_KEY, language)
  } catch {
    // Storage unavailable: the language still applies for this visit.
  }
}

/** Keeps <html lang> in step, for screen readers, hyphenation and spell-checking. */
export function applyLanguage(language: Language) {
  document.documentElement.lang = language
}
