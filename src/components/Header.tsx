import { useEffect, useState } from 'react'
import { CircleExclamationPoint, Columns3, List, Settings2, User, UserPlus, X } from 'lucide-react'
import { selectUnreadCount, useTaskStore, type SortBy, type ViewMode } from '../store/useTaskStore'

interface HeaderProps {
  /** Opens the customize panel. The button is disabled until this is provided. */
  onCustomize?: () => void
}

const VIEW_OPTIONS: { value: ViewMode; label: string; Icon: typeof List }[] = [
  { value: 'list', label: 'List', Icon: List },
  { value: 'board', label: 'Board', Icon: Columns3 },
]

export default function Header({ onCustomize }: HeaderProps) {
  const boardId = useTaskStore((s) => s.boardId)
  const viewMode = useTaskStore((s) => s.viewMode)
  const showCompleted = useTaskStore((s) => s.showCompleted)
  const sortBy = useTaskStore((s) => s.sortBy)
  const currentUser = useTaskStore((s) => s.currentUser)
  const syncError = useTaskStore((s) => s.syncError)
  const unreadCount = useTaskStore(selectUnreadCount)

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

  return (
    <header className="sticky top-0 z-20 border-b border-neutral-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 sm:px-6">
        <div className="mr-auto min-w-0">
          <h1 className="flex items-center gap-2 text-lg font-semibold text-neutral-900">
            My Tasks
            {unreadCount > 0 && (
              <span className="rounded-full bg-blue-600 px-1.5 py-0.5 text-[11px] font-semibold leading-none text-white">
                {unreadCount} new
              </span>
            )}
          </h1>
          <p className="truncate text-xs text-neutral-500">
            Board <span className="font-mono">{boardId}</span>
          </p>
        </div>

        <label className="flex items-center gap-1.5 rounded-md border border-neutral-200 px-2 py-1 focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-500">
          <User className="size-4 text-neutral-400" aria-hidden />
          <span className="sr-only">Who are you?</span>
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
            placeholder="Who are you?"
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
          Simulate assigned task
        </button>

        <button
          type="button"
          onClick={onCustomize}
          disabled={!onCustomize}
          title={onCustomize ? 'Customize sections and rules' : 'Coming soon'}
          className="inline-flex items-center gap-1.5 rounded-md border border-neutral-200 px-2.5 py-1.5 text-sm text-neutral-700 hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent"
        >
          <Settings2 className="size-4" aria-hidden />
          Customize
        </button>
      </div>

      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-2 px-4 pb-3 sm:px-6">
        <div role="radiogroup" aria-label="View" className="inline-flex rounded-md bg-neutral-100 p-0.5">
          {VIEW_OPTIONS.map(({ value, label, Icon }) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={viewMode === value}
              onClick={() => setViewMode(value)}
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-sm ${
                viewMode === value
                  ? 'bg-white font-medium text-neutral-900 shadow-sm'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              <Icon className="size-4" aria-hidden />
              {label}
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
          Show completed
        </label>

        <label className="inline-flex items-center gap-2 text-sm text-neutral-700">
          Sort
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortBy)}
            className="rounded-md border border-neutral-200 bg-white px-2 py-1 text-sm outline-none focus:border-blue-500"
          >
            <option value="manual">Manual</option>
            <option value="dueDate">Due date</option>
            <option value="title">Title</option>
          </select>
        </label>
      </div>

      {syncError && (
        <div role="alert" className="border-t border-amber-200 bg-amber-50">
          <div className="mx-auto flex max-w-5xl items-center gap-2 px-4 py-2 text-sm text-amber-900 sm:px-6">
            <CircleExclamationPoint className="size-4 shrink-0" aria-hidden />
            <span className="min-w-0 flex-1 truncate" title={syncError}>
              Couldn't save a change, so the board was reloaded. {syncError}
            </span>
            <button
              type="button"
              onClick={clearSyncError}
              aria-label="Dismiss"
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
