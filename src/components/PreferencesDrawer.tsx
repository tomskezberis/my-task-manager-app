import { useEffect, useRef } from 'react'
import { Monitor, Moon, Settings, Sun, X } from 'lucide-react'
import { useT } from '../i18n/useT'
import type { TranslationKey } from '../i18n/translations'
import type { ThemePreference } from '../lib/theme'
import LanguageSwitch from './LanguageSwitch'
import { useTaskStore } from '../store/useTaskStore'
import { useSlideOver } from './useSlideOver'

const THEME_OPTIONS: {
  value: ThemePreference
  label: TranslationKey
  hint: TranslationKey
  Icon: typeof Sun
  /** Mini preview: page, card and text colours of that theme. */
  preview: { page: string; card: string; line: string }
}[] = [
  {
    value: 'light',
    label: 'prefs.light',
    hint: 'prefs.lightHint',
    Icon: Sun,
    preview: { page: 'bg-[#fafafa]', card: 'bg-white border-[#e5e5e5]', line: 'bg-[#d4d4d4]' },
  },
  {
    value: 'dark',
    label: 'prefs.dark',
    hint: 'prefs.darkHint',
    Icon: Moon,
    preview: { page: 'bg-[#141517]', card: 'bg-[#1b1c1f] border-[#34363b]', line: 'bg-[#4a4d53]' },
  },
  {
    value: 'system',
    label: 'prefs.system',
    hint: 'prefs.systemHint',
    Icon: Monitor,
    preview: { page: 'bg-[linear-gradient(90deg,#fafafa_50%,#141517_50%)]', card: 'bg-transparent border-[#9c9fa6]', line: 'bg-[#9c9fa6]' },
  },
]

export default function PreferencesDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { mounted, entered } = useSlideOver(open)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!mounted) return null

  return (
    <div className="fixed inset-0 z-40" aria-hidden={!entered}>
      <div
        onClick={onClose}
        className={`absolute inset-0 bg-neutral-900/20 transition-opacity duration-200 dark:bg-black/50 ${
          entered ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="preferences-title"
        className={`absolute inset-y-0 right-0 flex w-full max-w-md flex-col border-l border-neutral-200 bg-surface shadow-xl transition-transform duration-200 ease-out ${
          entered ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <PreferencesBody onClose={onClose} />
      </aside>
    </div>
  )
}

function PreferencesBody({ onClose }: { onClose: () => void }) {
  const t = useT()
  const theme = useTaskStore((s) => s.theme)
  const setTheme = useTaskStore((s) => s.setTheme)
  const closeButton = useRef<HTMLButtonElement>(null)
  useEffect(() => closeButton.current?.focus(), [])

  return (
    <>
      <div className="flex items-center gap-2 border-b border-neutral-200 px-4 py-3">
        <Settings className="size-4 text-neutral-500" aria-hidden />
        <h2 id="preferences-title" className="text-base font-semibold text-neutral-900">
          {t('prefs.title')}
        </h2>
        <button
          ref={closeButton}
          type="button"
          onClick={onClose}
          aria-label={t('common.close')}
          title={t('common.closeEsc')}
          className="ml-auto rounded p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800"
        >
          <X className="size-4" aria-hidden />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-5">
        <section aria-labelledby="appearance-title">
          <h3 id="appearance-title" className="text-sm font-semibold text-neutral-900">
            {t('prefs.appearance')}
          </h3>
          <p className="mt-1 text-sm text-neutral-500">{t('prefs.appearanceHint')}</p>

          <div role="radiogroup" aria-labelledby="appearance-title" className="mt-4 grid grid-cols-3 gap-3">
            {THEME_OPTIONS.map(({ value, label, hint, Icon, preview }) => {
              const selected = theme === value
              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setTheme(value)}
                  className={`flex flex-col overflow-hidden rounded-lg border text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 ${
                    selected ? 'border-blue-500 ring-1 ring-blue-500' : 'border-neutral-200 hover:border-neutral-300'
                  }`}
                >
                  {/* Fixed colours on purpose: each preview shows its own theme. */}
                  <span className={`flex h-16 items-end p-2 ${preview.page}`} aria-hidden>
                    <span className={`flex w-full flex-col gap-1 rounded border p-1.5 ${preview.card}`}>
                      <span className={`h-1 w-3/4 rounded-full ${preview.line}`} />
                      <span className={`h-1 w-1/2 rounded-full ${preview.line}`} />
                    </span>
                  </span>
                  <span className="flex items-center gap-1.5 px-2.5 pt-2 text-sm font-medium text-neutral-900">
                    <Icon className="size-4" aria-hidden />
                    {t(label)}
                  </span>
                  <span className="px-2.5 pb-2.5 pt-0.5 text-xs text-neutral-500">{t(hint)}</span>
                </button>
              )
            })}
          </div>
        </section>

        <section aria-labelledby="language-title" className="mt-8">
          <div className="flex items-center gap-3">
            <h3 id="language-title" className="text-sm font-semibold text-neutral-900">
              {t('language.label')}
            </h3>
            <LanguageSwitch className="ml-auto" />
          </div>
          <p className="mt-1 text-sm text-neutral-500">{t('language.hint')}</p>
        </section>
      </div>
    </>
  )
}
