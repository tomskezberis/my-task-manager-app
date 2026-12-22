import { useMemo, useRef, useState } from 'react'
import { ChevronDown, ChevronRight, Lock, Pencil, Plus, Trash } from 'lucide-react'
import { sortSections, useTaskStore, visibleTasksInSection } from '../store/useTaskStore'
import type { Section, Task } from '../types/task'
import TaskRow from './TaskRow'

export default function ListView() {
  // Zustand v5: select raw arrays, derive with useMemo.
  const sections = useTaskStore((s) => s.sections)
  const tasks = useTaskStore((s) => s.tasks)
  const showCompleted = useTaskStore((s) => s.showCompleted)
  const sortBy = useTaskStore((s) => s.sortBy)
  const openTaskId = useTaskStore((s) => s.openTaskId)

  const sorted = useMemo(() => sortSections(sections), [sections])
  const tasksBySection = useMemo(() => {
    const map = new Map<string, Task[]>()
    for (const s of sections) map.set(s.id, visibleTasksInSection(tasks, s.id, { showCompleted, sortBy }))
    return map
  }, [sections, tasks, showCompleted, sortBy])

  return (
    <div className="space-y-4">
      {sorted.map((section) => (
        <SectionBlock
          key={section.id}
          section={section}
          tasks={tasksBySection.get(section.id) ?? []}
          openTaskId={openTaskId}
        />
      ))}
      <AddSection />
    </div>
  )
}

// ---------------------------------------------------------------------------

function SectionBlock({
  section,
  tasks,
  openTaskId,
}: {
  section: Section
  tasks: Task[]
  openTaskId: string | null
}) {
  const toggleSectionCollapsed = useTaskStore((s) => s.toggleSectionCollapsed)
  const renameSection = useTaskStore((s) => s.renameSection)
  const deleteSection = useTaskStore((s) => s.deleteSection)

  const [renaming, setRenaming] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const collapsed = section.is_collapsed
  const Chevron = collapsed ? ChevronRight : ChevronDown

  return (
    <section className="overflow-hidden rounded-lg border border-neutral-200 bg-white shadow-sm">
      <div className="group flex items-center gap-1 border-b border-neutral-100 bg-neutral-50/60 px-2 py-1.5">
        <button
          type="button"
          onClick={() => toggleSectionCollapsed(section.id)}
          aria-expanded={!collapsed}
          aria-label={collapsed ? `Expand ${section.name}` : `Collapse ${section.name}`}
          className="rounded p-1 text-neutral-500 hover:bg-neutral-200/60"
        >
          <Chevron className="size-4" aria-hidden />
        </button>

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

        <span className="ml-1 text-xs text-neutral-400">{tasks.length}</span>

        <div className="ml-auto flex items-center gap-0.5">
          {confirmingDelete ? (
            <>
              <span className="mr-1 text-xs text-neutral-600">Delete section? Its tasks will be kept.</span>
              <button
                type="button"
                onClick={() => deleteSection(section.id)}
                className="rounded bg-red-600 px-2 py-0.5 text-xs font-medium text-white hover:bg-red-700"
              >
                Delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmingDelete(false)}
                className="rounded px-2 py-0.5 text-xs text-neutral-600 hover:bg-neutral-200/60"
              >
                Cancel
              </button>
            </>
          ) : (
            !section.is_locked &&
            !renaming && (
              <div className="flex opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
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
            )
          )}
        </div>
      </div>

      {!collapsed && (
        <div>
          {tasks.map((task) => (
            <TaskRow key={task.id} task={task} selected={task.id === openTaskId} />
          ))}
          {tasks.length === 0 && section.is_locked && (
            <p className="px-4 py-3 text-sm text-neutral-400">Tasks assigned to you will show up here.</p>
          )}
          <AddTask sectionId={section.id} />
        </div>
      )}
    </section>
  )
}

// ---------------------------------------------------------------------------

function AddTask({ sectionId }: { sectionId: string }) {
  const addTask = useTaskStore((s) => s.addTask)
  const [adding, setAdding] = useState(false)

  if (!adding) {
    return (
      <button
        type="button"
        onClick={() => setAdding(true)}
        className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-neutral-500 hover:bg-neutral-50 hover:text-neutral-800"
      >
        <Plus className="size-4" aria-hidden />
        Add task
      </button>
    )
  }

  return (
    <div className="flex items-center gap-3 px-3 py-1.5">
      <span className="w-2" />
      <span className="size-[18px] shrink-0 rounded-full border border-dashed border-neutral-300" />
      <InlineInput
        initial=""
        placeholder="Task name, then Enter"
        ariaLabel="New task name"
        className="text-sm"
        keepOpen
        onSubmit={(title) => addTask(sectionId, title)}
        onCancel={() => setAdding(false)}
      />
    </div>
  )
}

function AddSection() {
  const addSection = useTaskStore((s) => s.addSection)
  const [adding, setAdding] = useState(false)

  if (!adding) {
    return (
      <button
        type="button"
        onClick={() => setAdding(true)}
        className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-neutral-300 py-2.5 text-sm text-neutral-500 hover:border-neutral-400 hover:bg-white hover:text-neutral-800"
      >
        <Plus className="size-4" aria-hidden />
        Add section
      </button>
    )
  }

  return (
    <div className="rounded-lg border border-neutral-200 bg-white px-3 py-2 shadow-sm">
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
function InlineInput({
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
