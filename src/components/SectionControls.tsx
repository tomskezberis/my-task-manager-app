import { useRef, useState, type ReactNode } from 'react'
import { Lock, Pencil, Plus, Trash } from 'lucide-react'
import { activeProjectOf, useTaskStore } from '../store/useTaskStore'
import { sectionLabel } from '../i18n/translations'
import { useT } from '../i18n/useT'
import type { Section } from '../types/task'

/** Section header, task and section creation, shared by List (rows) and Board (columns). */

export function SectionHeader({
  section,
  count,
  leading,
  className = '',
}: {
  section: Section
  count: number
  /** Rendered before the title, e.g. the collapse chevron in List view. */
  leading?: ReactNode
  className?: string
}) {
  const t = useT()
  // The locked intake section shows a translated name; custom names are shown as typed.
  const label = sectionLabel(section, t)
  const renameSection = useTaskStore((s) => s.renameSection)
  const deleteSection = useTaskStore((s) => s.deleteSection)
  const [renaming, setRenaming] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  return (
    <>
      <div className={`group flex min-h-9 items-center gap-1 ${className}`}>
        {leading}
        {renaming ? (
          <InlineInput
            initial={section.name}
            ariaLabel={t('section.name')}
            className="text-sm font-semibold"
            onSubmit={(name) => {
              renameSection(section.id, name)
              setRenaming(false)
            }}
            onCancel={() => setRenaming(false)}
          />
        ) : (
          <h2
            className="flex min-w-0 items-center gap-1.5 text-sm font-semibold text-neutral-900"
            onDoubleClick={() => !section.is_locked && setRenaming(true)}
          >
            {section.is_locked && (
              <Lock className="size-3.5 shrink-0 text-neutral-400" aria-label={t('section.locked')} />
            )}
            <span className="truncate">{label}</span>
          </h2>
        )}
        {!renaming && <span className="ml-1 text-xs text-neutral-400">{count}</span>}

        {!section.is_locked && !renaming && !confirmingDelete && (
          <div className="ml-auto flex opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
            <button
              type="button"
              onClick={() => setRenaming(true)}
              aria-label={t('section.renameNamed', { name: label })}
              title={t('common.rename')}
              className="rounded p-1 text-neutral-500 hover:bg-neutral-200/60 hover:text-neutral-800"
            >
              <Pencil className="size-3.5" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => setConfirmingDelete(true)}
              aria-label={t('section.deleteNamed', { name: label })}
              title={t('common.delete')}
              className="rounded p-1 text-neutral-500 hover:bg-red-50 hover:text-red-600"
            >
              <Trash className="size-3.5" aria-hidden />
            </button>
          </div>
        )}
      </div>

      {confirmingDelete && (
        <div className="flex flex-wrap items-center gap-2 border-b border-red-100 bg-red-50 px-3 py-2 text-xs text-red-900">
          <span className="mr-auto">{t('section.confirmDelete')}</span>
          <button
            type="button"
            onClick={() => deleteSection(section.id)}
            className="rounded bg-red-600 px-2 py-0.5 font-medium text-white hover:bg-red-700"
          >
            {t('common.delete')}
          </button>
          <button
            type="button"
            onClick={() => setConfirmingDelete(false)}
            className="rounded px-2 py-0.5 text-red-900 hover:bg-red-100"
          >
            {t('common.cancel')}
          </button>
        </div>
      )}
    </>
  )
}

export function AddTaskInline({ sectionId, variant }: { sectionId: string; variant: 'row' | 'card' }) {
  const t = useT()
  const addTask = useTaskStore((s) => s.addTask)
  // Inside a project view, new tasks join that project; in My Tasks they start private.
  const project = useTaskStore((s) => activeProjectOf(s.activeView))
  const [adding, setAdding] = useState(false)

  if (!adding) {
    return (
      <button
        type="button"
        onClick={() => setAdding(true)}
        className={
          variant === 'row'
            ? 'flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-neutral-500 hover:bg-neutral-50 hover:text-neutral-800'
            : 'flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-neutral-500 hover:bg-neutral-200/60 hover:text-neutral-800'
        }
      >
        <Plus className="size-4" aria-hidden />
        {t('section.addTask')}
      </button>
    )
  }

  const input = (
    <InlineInput
      initial=""
      placeholder={t('section.taskPlaceholder')}
      ariaLabel={t('section.newTaskName')}
      className="text-sm"
      keepOpen
      onSubmit={(title) => addTask(sectionId, title, project ? { projects: [project] } : {})}
      onCancel={() => setAdding(false)}
    />
  )

  return variant === 'row' ? (
    <div className="flex items-center gap-3 px-3 py-1.5">
      <span className="w-2" />
      <span className="size-[18px] shrink-0 rounded-full border border-dashed border-neutral-300" />
      {input}
    </div>
  ) : (
    <div className="flex rounded-lg border border-neutral-200 bg-surface p-2 shadow-sm">{input}</div>
  )
}

export function AddSectionButton({ variant }: { variant: 'list' | 'board' }) {
  const t = useT()
  const addSection = useTaskStore((s) => s.addSection)
  const [adding, setAdding] = useState(false)
  const frame = variant === 'list' ? 'w-full' : 'w-72 shrink-0'

  if (!adding) {
    return (
      <button
        type="button"
        onClick={() => setAdding(true)}
        className={`${frame} flex items-center justify-center gap-2 rounded-lg border border-dashed border-neutral-300 py-2.5 text-sm text-neutral-500 hover:border-neutral-400 hover:bg-surface hover:text-neutral-800`}
      >
        <Plus className="size-4" aria-hidden />
        {t('section.addSection')}
      </button>
    )
  }

  return (
    <div className={`${frame} flex rounded-lg border border-neutral-200 bg-surface px-3 py-2 shadow-sm`}>
      <InlineInput
        initial=""
        placeholder={t('section.sectionPlaceholder')}
        ariaLabel={t('section.newSectionName')}
        className="text-sm font-semibold"
        onSubmit={(name) => {
          addSection(name)
          setAdding(false)
        }}
        onCancel={() => setAdding(false)}
      />
    </div>
  )
}

/**
 * Text field that submits a trimmed, non-empty value on Enter and cancels on Escape.
 * Blurring submits a non-empty value, or cancels when empty.
 * With `keepOpen`, it clears after each submit so several entries can be typed in a row.
 */
export function InlineInput({
  initial,
  placeholder,
  ariaLabel,
  className = '',
  keepOpen = false,
  onSubmit,
  onCancel,
}: {
  initial: string
  placeholder?: string
  ariaLabel: string
  className?: string
  keepOpen?: boolean
  onSubmit: (value: string) => void
  onCancel: () => void
}) {
  const [value, setValue] = useState(initial)
  // Some browsers fire blur when the input is removed after Enter/Escape;
  // this stops that blur from submitting a second time.
  const closed = useRef(false)

  const close = () => {
    closed.current = true
    onCancel()
  }

  const submit = (fromBlur: boolean) => {
    if (closed.current) return
    const clean = value.trim()
    if (!clean) return close()
    if (keepOpen && !fromBlur) {
      onSubmit(clean)
      setValue('')
      return
    }
    closed.current = true
    onSubmit(clean)
    if (keepOpen) onCancel()
  }

  return (
    <input
      autoFocus
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') submit(false)
        if (e.key === 'Escape') close()
      }}
      onBlur={() => submit(true)}
      placeholder={placeholder}
      aria-label={ariaLabel}
      maxLength={200}
      className={`min-w-0 flex-1 rounded border border-blue-500 bg-surface px-1.5 py-0.5 outline-none ring-1 ring-blue-500 ${className}`}
    />
  )
}
