import { useMemo } from 'react'
import { enUS, lv as lvLocale, type Locale } from 'date-fns/locale'
import { useTaskStore } from '../store/useTaskStore'
import { makeTranslate, type Language } from './translations'

const DATE_LOCALES: Record<Language, Locale> = { en: enUS, lv: lvLocale }

/** Translate function for the current language. Re-renders the component when it changes. */
export function useT() {
  const language = useTaskStore((s) => s.language)
  return useMemo(() => makeTranslate(language), [language])
}

/** date-fns locale for the current language. */
export function useDateLocale(): Locale {
  return DATE_LOCALES[useTaskStore((s) => s.language)]
}
