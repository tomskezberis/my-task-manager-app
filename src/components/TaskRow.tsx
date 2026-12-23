import type { KeyboardEvent } from 'react'
import { useT } from '../i18n/useT'
import { useTaskStore } from '../store/useTaskStore'
import type { Task } from '../types/task'
import type { SortableBindings } from './dnd/SortableTask'
import { CompleteCheckbox, DueDate, ProjectPills, UnreadDot } from './TaskBits'

interface TaskRowProps {
  task: Task
  selected?: boolean
  /** Drag bindings from <SortableTask>; absent for the drag overlay copy. */
  sortable?: SortableBindings
  /** Render as the floating copy that follows the pointer while dragging. */
  overlay?: boolean
}

export default function TaskRow({ task, selected = false, sortable, overlay = false }: TaskRowProps) {
  const t = useT()
  const openTask = useTaskStore((s) => s.openTask)

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    sortable?.listeners?.onKeyDown?.(e) // Space picks the task up for keyboard dragging.
    if (e.defaultPrevented || e.target !== e.currentTarget) return
    if (e.key === 'Enter') {
      e.preventDefault()
      openTask(task.id)
    }
  }

  const look = overlay
    ? 'rounded-md border border-neutral-200 bg-surface shadow-lg ring-1 ring-black/5 cursor-grabbing'
    : sortable?.isDragging
      ? 'bg-blue-50/60 opacity-40'
      : selected
        ? 'bg-blue-50'
        : 'bg-surface hover:bg-neutral-50'

  return (
    <div
      ref={sortable?.setNodeRef}
      style={sortable?.style}
      {...sortable?.attributes}
      {...sortable?.listeners}
      role="button"
      tabIndex={overlay ? -1 : 0}
      aria-current={selected || undefined}
      onClick={() => !overlay && openTask(task.id)}
      onKeyDown={onKeyDown}
      className={`group flex cursor-pointer items-center gap-3 border-b border-neutral-100 px-3 py-2 outline-none last:border-b-0 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500 ${look}`}
    >
      <UnreadDot unread={task.is_unread} />
      <CompleteCheckbox task={task} />

      <div className="min-w-0 flex-1">
        <p
          className={`truncate text-sm ${
            task.is_completed
              ? 'text-neutral-400 line-through'
              : task.is_unread
                ? 'font-semibold text-neutral-900'
                : 'text-neutral-900'
          }`}
        >
          {task.title}
        </p>
        {task.assigned_by && <p className="truncate text-xs text-neutral-500">{t('task.from', { name: task.assigned_by })}</p>}
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <ProjectPills projects={task.projects} />
      </div>

      <span className="flex min-w-28 shrink-0 justify-end">
        <DueDate task={task} />
      </span>
    </div>
  )
}
