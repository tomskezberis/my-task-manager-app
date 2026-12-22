import type { KeyboardEvent } from 'react'
import { useTaskStore } from '../store/useTaskStore'
import type { Task } from '../types/task'
import type { SortableBindings } from './dnd/SortableTask'
import { AssigneeChip, CompleteCheckbox, DueDate, ProjectPills, UnreadDot } from './TaskBits'

interface TaskCardProps {
  task: Task
  selected?: boolean
  sortable?: SortableBindings
  overlay?: boolean
}

/** Compact task card for Board view columns. */
export default function TaskCard({ task, selected = false, sortable, overlay = false }: TaskCardProps) {
  const openTask = useTaskStore((s) => s.openTask)

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    sortable?.listeners?.onKeyDown?.(e)
    if (e.defaultPrevented || e.target !== e.currentTarget) return
    if (e.key === 'Enter') {
      e.preventDefault()
      openTask(task.id)
    }
  }

  const look = overlay
    ? 'border-neutral-300 shadow-lg ring-1 ring-black/5 rotate-1 cursor-grabbing'
    : sortable?.isDragging
      ? 'border-dashed border-blue-300 bg-blue-50/60 opacity-40'
      : selected
        ? 'border-blue-400 ring-1 ring-blue-400'
        : 'border-neutral-200 hover:border-neutral-300 hover:shadow'

  const hasMeta = task.due_date || task.assignee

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
      className={`cursor-pointer rounded-lg border bg-surface p-2.5 shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${look}`}
    >
      <div className="flex items-start gap-2">
        <span className="mt-[5px] flex">
          <UnreadDot unread={task.is_unread} />
        </span>
        <CompleteCheckbox task={task} />
        <p
          className={`line-clamp-3 min-w-0 flex-1 text-sm leading-[18px] ${
            task.is_completed
              ? 'text-neutral-400 line-through'
              : task.is_unread
                ? 'font-semibold text-neutral-900'
                : 'text-neutral-900'
          }`}
        >
          {task.title}
        </p>
      </div>

      {/* Indent to line up with the title (dot slot + checkbox + gaps). */}
      <div className="mt-2 flex flex-wrap items-center gap-1 pl-[42px]">
        <ProjectPills projects={task.projects} />
      </div>

      {hasMeta && (
        <div className="mt-2 flex items-center justify-between gap-2 pl-[42px]">
          <AssigneeChip name={task.assignee} />
          <DueDate task={task} className="ml-auto shrink-0" />
        </div>
      )}
    </div>
  )
}
