import { useCallback, useEffect, useState } from 'react'
import { CircleExclamationPoint, LoaderCircle, RefreshCw } from 'lucide-react'
import BoardView from './components/BoardView'
import Header from './components/Header'
import ListView from './components/ListView'
import GuideDrawer from './components/GuideDrawer'
import PreferencesDrawer from './components/PreferencesDrawer'
import RulesDrawer from './components/RulesDrawer'
import Sidebar from './components/Sidebar'
import TaskDrawer from './components/TaskDrawer'
import { applyLanguage } from './i18n/language'
import { useT } from './i18n/useT'
import { applyTheme, watchSystemTheme } from './lib/theme'
import { activeProjectOf, useTaskStore } from './store/useTaskStore'

export default function App() {
  const t = useT()
  const language = useTaskStore((s) => s.language)
  useEffect(() => {
    applyLanguage(language)
    document.title = t('header.myTasks')
  }, [language, t])
  const init = useTaskStore((s) => s.init)
  const status = useTaskStore((s) => s.status)
  const error = useTaskStore((s) => s.error)
  const boardId = useTaskStore((s) => s.boardId)
  const viewMode = useTaskStore((s) => s.viewMode)
  const sortBy = useTaskStore((s) => s.sortBy)
  const project = useTaskStore((s) => activeProjectOf(s.activeView))
  const [rulesOpen, setRulesOpen] = useState(false)
  const closeRules = useCallback(() => setRulesOpen(false), [])
  const [preferencesOpen, setPreferencesOpen] = useState(false)
  const closePreferences = useCallback(() => setPreferencesOpen(false), [])
  const [guideOpen, setGuideOpen] = useState(false)
  const closeGuide = useCallback(() => setGuideOpen(false), [])

  // Apply the saved theme, and follow the OS while "System" is chosen.
  const theme = useTaskStore((s) => s.theme)
  useEffect(() => {
    applyTheme(theme)
    if (theme === 'system') return watchSystemTheme(() => applyTheme('system'))
  }, [theme])

  useEffect(() => {
    void init()
  }, [init])

  // Live updates: subscribe once the board has loaded; catch up after sleep or going offline.
  const ready = status === 'ready'
  useEffect(() => {
    if (!ready) return
    const store = useTaskStore.getState()
    store.startRealtime()
    let hiddenAt = 0
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') hiddenAt = Date.now()
      else if (hiddenAt && Date.now() - hiddenAt > 30_000) store.resyncRealtime()
    }
    const onOnline = () => store.resyncRealtime()
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('online', onOnline)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('online', onOnline)
      store.stopRealtime()
    }
  }, [ready, boardId])

  if (status === 'idle' || status === 'loading') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 text-neutral-500">
        <LoaderCircle className="size-6 animate-spin" aria-hidden />
        <p className="text-sm">{t('app.loading', { board: boardId })}</p>
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div role="alert" className="w-full max-w-md rounded-lg border border-red-200 bg-surface p-6 shadow-sm">
          <div className="flex items-center gap-2 text-red-700 dark:text-red-400">
            <CircleExclamationPoint className="size-5" aria-hidden />
            <h1 className="font-semibold">{t('app.loadError')}</h1>
          </div>
          <p className="mt-2 text-sm break-words text-neutral-600">{error}</p>
          <button
            type="button"
            onClick={() => void init()}
            className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white dark:text-neutral-50 hover:bg-neutral-700"
          >
            <RefreshCw className="size-4" aria-hidden />
            {t('app.tryAgain')}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar onOpenPreferences={() => setPreferencesOpen(true)} onOpenGuide={() => setGuideOpen(true)} />
      <div className="min-w-0 flex-1">
        <Header onCustomize={() => setRulesOpen(true)} />
        <main
          className={
            viewMode === 'list' ? 'mx-auto max-w-5xl px-4 py-6 sm:px-6' : 'px-4 py-6 sm:px-6'
          }
        >
          {(project || sortBy !== 'manual') && (
            <div className="mb-3 space-y-1 text-xs text-neutral-500">
              {project && (
                <p>{t('app.projectNote', { project })}</p>
              )}
              {sortBy !== 'manual' && (
                <p>{t(sortBy === 'dueDate' ? 'app.sortNote.dueDate' : 'app.sortNote.title')}</p>
              )}
            </div>
          )}
          {viewMode === 'list' ? <ListView /> : <BoardView />}
        </main>
      </div>
      <TaskDrawer />
      <RulesDrawer open={rulesOpen} onClose={closeRules} />
      <PreferencesDrawer open={preferencesOpen} onClose={closePreferences} />
      <GuideDrawer open={guideOpen} onClose={closeGuide} />
    </div>
  )
}
