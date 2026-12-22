import { differenceInCalendarDays, format, isThisYear, parseISO } from 'date-fns'
import { Calendar, Check, Lock } from 'lucide-react'
import { useTaskStore } from '../store/useTaskStore'
import type { Task } from '../types/task'
import { projectColor } from '../utils/projectColor'

interface TaskRowProps {
  task: Task
  selected: boolean
}

function dueLabel(dueDate: string, completed: boolean): { text: string; className: string } {
  const date = parseISO(dueDate)
  const diff = differenceInCalendarDays(date, new Date())
  const text =
    diff === 0
      ? 'Today'
      : diff === 1
        ? 'Tomorrow'
        : diff === -1
          ? 'Yesterday'
          : format(date, isThisYear(date) ? 'MMM d' : 'MMM d, yyyy')

  if (completed) return { text, className: 'text-neutral-400' }
  if (diff < 0) return { text, className: 'text-red-600' }
  if (diff === 0) return { text, className: 'text-emerald-700' }
  return { text, className: 'text-neutral-500' }
}

export default function TaskRow({ task, selected }: TaskRowProps) {
  const openTask = useTaskStore((s) => s.openTask)
  const toggleTaskComplete = useTaskStore((s) => s.toggleTaskComplete)
  const due = task.due_date ? dueLabel(task.due_date, task.is_completed) : null

  return (
    <div
      role="button"
      tabIndex={0}
      aria-current={selected || undefined}
      onClick={() => openTask(task.id)}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          openTask(task.id)
        }
      }}
      className={`group flex cursor-pointer items-center gap-3 border-b border-neutral-100 px-3 py-2 outline-none last:border-b-0 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500 ${
        selected ? 'bg-blue-50' : 'hover:bg-neutral-50'
      }`}
    >
      {/* Fixed-width slot so titles line up whether or not the dot shows. */}
      <span className="flex w-2 shrink-0 justify-center">
        {task.is_unread && (
          <span className="size-2 rounded-full bg-blue-600" aria-label="Unread" title="Unread" />
        )}
      </span>

      <button
        type="button"
        role="checkbox"
        aria-checked={task.is_completed}
        aria-label={task.is_completed ? 'Mark incomplete' : 'Mark complete'}
        onClick={(e) => {
          e.stopPropagation()
          toggleTaskComplete(task.id)
        }}
        className={`flex size-[18px] shrink-0 items-center justify-center rounded-full border transition-colors ${
          task.is_completed
            ? 'border-emerald-600 bg-emerald-600 text-white'
            : 'border-neutral-300 text-transparent hover:border-emerald-600 hover:text-emerald-600'
        }`}
      >
        <Check className="size-3" strokeWidth={3} aria-hidden />
      </button>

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
        {task.assigned_by && (
          <p className="truncate text-xs text-neutral-500">From {task.assigned_by}</p>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1">
        {task.projects.length === 0 ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-neutral-100 px-2 py-0.5 text-xs text-neutral-600">
            <Lock className="size-3" aria-hidden />
            Private
          </span>
        ) : (
          task.projects.map((p) => (
            <span
              key={p}
              className={`max-w-32 truncate rounded-full px-2 py-0.5 text-xs font-medium ${projectColor(p)}`}
            >
              {p}
            </span>
          ))
        )}
      </div>

      <span
        className={`flex w-24 shrink-0 items-center justify-end gap-1 text-xs ${due?.className ?? ''}`}
      >
        {due && (
          <>
            <Calendar className="size-3.5" aria-hidden />
            {due.text}
          </>
        )}
      </span>
    </div>
  )
}
