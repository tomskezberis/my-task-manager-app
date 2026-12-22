import { useRef, useState, type ReactNode } from 'react'
import { Lock, Pencil, Plus, Trash } from 'lucide-react'
import { useTaskStore } from '../store/useTaskStore'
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
            ariaLabel="Section name"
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
              <Lock className="size-3.5 shrink-0 text-neutral-400" aria-label="Locked section" />
            )}
            <span className="truncate">{section.name}</span>
          </h2>
        )}
        {!renaming && <span className="ml-1 text-xs text-neutral-400">{count}</span>}

        {!section.is_locked && !renaming && !confirmingDelete && (
          <div className="ml-auto flex opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
            <button
              type="button"
              onClick={() => setRenaming(true)}
              aria-label={`Rename ${section.name}`}
              title="Rename"
              className="rounded p-1 text-neutral-500 hover:bg-neutral-200/60 hover:text-neutral-800"
            >
              <Pencil className="size-3.5" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => setConfirmingDelete(true)}
              aria-label={`Delete ${section.name}`}
              title="Delete"
              className="rounded p-1 text-neutral-500 hover:bg-red-50 hover:text-red-600"
            >
              <Trash className="size-3.5" aria-hidden />
            </button>
          </div>
        )}
      </div>

      {confirmingDelete && (
        <div className="flex flex-wrap items-center gap-2 border-b border-red-100 bg-red-50 px-3 py-2 text-xs text-red-900">
          <span className="mr-auto">Delete this section? Its tasks move to another section.</span>
          <button
            type="button"
            onClick={() => deleteSection(section.id)}
            className="rounded bg-red-600 px-2 py-0.5 font-medium text-white hover:bg-red-700"
          >
            Delete
          </button>
          <button
            type="button"
            onClick={() => setConfirmingDelete(false)}
            className="rounded px-2 py-0.5 text-red-900 hover:bg-red-100"
          >
            Cancel
          </button>
        </div>
      )}
    </>
  )
}

export function AddTaskInline({ sectionId, variant }: { sectionId: string; variant: 'row' | 'card' }) {
  const addTask = useTaskStore((s) => s.addTask)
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
        Add task
      </button>
    )
  }

  const input = (
    <InlineInput
      initial=""
      placeholder="Task name, then Enter"
      ariaLabel="New task name"
      className="text-sm"
      keepOpen
      onSubmit={(title) => addTask(sectionId, title)}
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
    <div className="flex rounded-lg border border-neutral-200 bg-white p-2 shadow-sm">{input}</div>
  )
}

export function AddSectionButton({ variant }: { variant: 'list' | 'board' }) {
  const addSection = useTaskStore((s) => s.addSection)
  const [adding, setAdding] = useState(false)
  const frame = variant === 'list' ? 'w-full' : 'w-72 shrink-0'

  if (!adding) {
    return (
      <button
        type="button"
        onClick={() => setAdding(true)}
        className={`${frame} flex items-center justify-center gap-2 rounded-lg border border-dashed border-neutral-300 py-2.5 text-sm text-neutral-500 hover:border-neutral-400 hover:bg-white hover:text-neutral-800`}
      >
        <Plus className="size-4" aria-hidden />
        Add section
      </button>
    )
  }

  return (
    <div className={`${frame} flex rounded-lg border border-neutral-200 bg-white px-3 py-2 shadow-sm`}>
      <InlineInput
        initial=""
        placeholder="Section name, then Enter"
        ariaLabel="New section name"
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
      className={`min-w-0 flex-1 rounded border border-blue-500 bg-white px-1.5 py-0.5 outline-none ring-1 ring-blue-500 ${className}`}
    />
  )
}
