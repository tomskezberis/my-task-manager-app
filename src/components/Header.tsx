import { useEffect, useState } from 'react'
import {
  CircleExclamationPoint,
  Columns3,
  List,
  PanelLeftOpen,
  Settings2,
  User,
  UserPlus,
  X,
} from 'lucide-react'
import {
  activeProjectOf,
  selectUnreadCount,
  useTaskStore,
  type SortBy,
  type ViewMode,
} from '../store/useTaskStore'
import type { RealtimeStatus } from '../lib/realtime'
import { useT } from '../i18n/useT'
import type { TranslationKey } from '../i18n/translations'
import { projectColor, projectDotColor } from '../utils/projectColor'

interface HeaderProps {
  /** Opens the customize panel. The button is disabled until this is provided. */
  onCustomize?: () => void
}

const VIEW_OPTIONS: { value: ViewMode; label: TranslationKey; Icon: typeof List }[] = [
  { value: 'list', label: 'header.list', Icon: List },
  { value: 'board', label: 'header.board.view', Icon: Columns3 },
]

export default function Header({ onCustomize }: HeaderProps) {
  const t = useT()
  const boardId = useTaskStore((s) => s.boardId)
  const viewMode = useTaskStore((s) => s.viewMode)
  const showCompleted = useTaskStore((s) => s.showCompleted)
  const sortBy = useTaskStore((s) => s.sortBy)
  const currentUser = useTaskStore((s) => s.currentUser)
  const syncError = useTaskStore((s) => s.syncError)
  const unreadCount = useTaskStore(selectUnreadCount)
  const realtimeStatus = useTaskStore((s) => s.realtimeStatus)
  const project = useTaskStore((s) => activeProjectOf(s.activeView))
  const sidebarOpen = useTaskStore((s) => s.sidebarOpen)
  const setSidebarOpen = useTaskStore((s) => s.setSidebarOpen)

  const setViewMode = useTaskStore((s) => s.setViewMode)
  const setShowCompleted = useTaskStore((s) => s.setShowCompleted)
  const setSortBy = useTaskStore((s) => s.setSortBy)
  const setCurrentUser = useTaskStore((s) => s.setCurrentUser)
  const simulateAssignedTask = useTaskStore((s) => s.simulateAssignedTask)
  const clearSyncError = useTaskStore((s) => s.clearSyncError)

  // Edit the name locally; save it on Enter or when the field loses focus.
  const [nameDraft, setNameDraft] = useState(currentUser ?? '')
  useEffect(() => setNameDraft(currentUser ?? ''), [currentUser])
  const commitName = () => {
    if (nameDraft.trim() !== (currentUser ?? '')) setCurrentUser(nameDraft)
  }

  const syncMessage = syncError
    ? t('sync.failed', { action: t(syncError.action), message: syncError.message })
    : ''

  return (
    <header className="sticky top-0 z-20 border-b border-neutral-200 bg-surface/95 backdrop-blur">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 sm:px-6">
        <div className="mr-auto flex min-w-0 items-center gap-2">
          {!sidebarOpen && (
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label={t('header.openSidebar')}
              title={t('header.openSidebar')}
              className="rounded p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800"
            >
              <PanelLeftOpen className="size-5" aria-hidden />
            </button>
          )}
          <div className="min-w-0">
            {project ? (
              <h1 className="flex min-w-0 items-center gap-2 text-lg font-semibold text-neutral-900">
                <span
                  className={`inline-flex min-w-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 ${projectColor(project)}`}
                >
                  <span className={`size-2 shrink-0 rounded-full ${projectDotColor(project)}`} aria-hidden />
                  <span className="truncate">{project}</span>
                </span>
              </h1>
            ) : (
              <h1 className="flex items-center gap-2 text-lg font-semibold text-neutral-900">
                {t('header.myTasks')}
                {unreadCount > 0 && (
                  <span className="rounded-full bg-blue-600 px-1.5 py-0.5 text-[11px] font-semibold leading-none text-white">
                    {t('header.new', { count: unreadCount })}
                  </span>
                )}
              </h1>
            )}
            <p className="truncate text-xs text-neutral-500">
              {project ? t('header.projectOnBoard') : t('header.board')}{' '}
              <span className="font-mono">{boardId}</span>
              <LiveDot status={realtimeStatus} label={t(`realtime.${realtimeStatus}`)} />
            </p>
          </div>
        </div>

        <label className="flex items-center gap-1.5 rounded-md border border-neutral-200 px-2 py-1 focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-500">
          <User className="size-4 text-neutral-400" aria-hidden />
          <span className="sr-only">{t('header.whoAreYou')}</span>
          <input
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
            onBlur={commitName}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur()
              if (e.key === 'Escape') {
                setNameDraft(currentUser ?? '')
                e.currentTarget.blur()
              }
            }}
            placeholder={t('header.whoAreYou')}
            maxLength={40}
            className="w-32 bg-transparent text-sm outline-none placeholder:text-neutral-400"
          />
        </label>

        <button
          type="button"
          onClick={() => simulateAssignedTask()}
          className="inline-flex items-center gap-1.5 rounded-md border border-neutral-200 px-2.5 py-1.5 text-sm text-neutral-700 hover:bg-neutral-100"
        >
          <UserPlus className="size-4" aria-hidden />
          {t('header.simulate')}
        </button>

        <button
          type="button"
          onClick={onCustomize}
          disabled={!onCustomize}
          title={t('header.customizeTitle')}
          className="inline-flex items-center gap-1.5 rounded-md border border-neutral-200 px-2.5 py-1.5 text-sm text-neutral-700 hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent"
        >
          <Settings2 className="size-4" aria-hidden />
          {t('header.customize')}
        </button>
      </div>

      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-2 px-4 pb-3 sm:px-6">
        <div role="radiogroup" aria-label={t('header.view')} className="inline-flex rounded-md bg-neutral-100 p-0.5">
          {VIEW_OPTIONS.map(({ value, label, Icon }) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={viewMode === value}
              onClick={() => setViewMode(value)}
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-sm ${
                viewMode === value
                  ? 'bg-surface font-medium text-neutral-900 shadow-sm'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              <Icon className="size-4" aria-hidden />
              {t(label)}
            </button>
          ))}
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-neutral-700">
          <input
            type="checkbox"
            checked={showCompleted}
            onChange={(e) => setShowCompleted(e.target.checked)}
            className="size-4 accent-blue-600"
          />
          {t('header.showCompleted')}
        </label>

        <label className="inline-flex items-center gap-2 text-sm text-neutral-700">
          {t('header.sort')}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortBy)}
            className="rounded-md border border-neutral-200 bg-surface px-2 py-1 text-sm outline-none focus:border-blue-500"
          >
            <option value="manual">{t('header.sort.manual')}</option>
            <option value="dueDate">{t('header.sort.dueDate')}</option>
            <option value="title">{t('header.sort.title')}</option>
          </select>
        </label>
      </div>

      {syncError && (
        <div role="alert" className="border-t border-amber-200 bg-amber-50">
          <div className="mx-auto flex max-w-5xl items-center gap-2 px-4 py-2 text-sm text-amber-900 sm:px-6">
            <CircleExclamationPoint className="size-4 shrink-0" aria-hidden />
            <span className="min-w-0 flex-1 truncate" title={syncMessage}>
              {t('header.syncError', { error: syncMessage })}
            </span>
            <button
              type="button"
              onClick={clearSyncError}
              aria-label={t('common.dismiss')}
              className="rounded p-1 hover:bg-amber-100"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>
        </div>
      )}
    </header>
  )
}

/** Small connection indicator next to the board name; the label is the tooltip and screen reader text. */
function LiveDot({ status, label }: { status: RealtimeStatus; label: string }) {
  const color =
    status === 'connected'
      ? 'bg-emerald-500'
      : status === 'connecting'
        ? 'animate-pulse bg-amber-400'
        : 'bg-amber-500'
  return (
    <span title={label} className="ml-1.5 inline-flex size-3 items-center justify-center align-middle">
      <span className={`size-1.5 rounded-full ${color}`} aria-hidden />
      <span className="sr-only">{label}</span>
    </span>
  )
}
