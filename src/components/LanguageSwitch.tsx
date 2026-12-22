import { useT } from '../i18n/useT'
import { LANGUAGES } from '../i18n/translations'
import { useTaskStore } from '../store/useTaskStore'

/** Compact EN / LV segmented switch. */
export default function LanguageSwitch({ className = '' }: { className?: string }) {
  const t = useT()
  const language = useTaskStore((s) => s.language)
  const setLanguage = useTaskStore((s) => s.setLanguage)

  return (
    <div
      role="radiogroup"
      aria-label={t('language.label')}
      className={`inline-flex shrink-0 rounded-md bg-neutral-100 p-0.5 ${className}`}
    >
      {LANGUAGES.map((code) => (
        <button
          key={code}
          type="button"
          role="radio"
          aria-checked={language === code}
          // Each language names itself, so it's findable whichever one is active.
          aria-label={t(`language.${code}`)}
          title={t(`language.${code}`)}
          lang={code}
          onClick={() => setLanguage(code)}
          className={`rounded px-2 py-0.5 text-xs font-semibold tracking-wide ${
            language === code
              ? 'bg-surface text-neutral-900 shadow-sm'
              : 'text-neutral-500 hover:text-neutral-800'
          }`}
        >
          {code.toUpperCase()}
        </button>
      ))}
    </div>
  )
}
