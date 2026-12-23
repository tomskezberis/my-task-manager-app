import { differenceInCalendarDays, format, isThisYear, parseISO } from 'date-fns'
import { Calendar, Check, Lock, Repeat } from 'lucide-react'
import { useDateLocale, useT } from '../i18n/useT'
import { useTaskStore } from '../store/useTaskStore'
import type { Task } from '../types/task'
import { projectColor } from '../utils/projectColor'
import { describeRepeat } from '../utils/repeat'

/** Small pieces shared by TaskRow (List) and TaskCard (Board). */

export function UnreadDot({ unread }: { unread: boolean }) {
  const t = useT()
  // Fixed-width slot so titles line up whether or not the dot shows.
  return (
    <span className="flex w-2 shrink-0 justify-center">
      {unread && <span className="size-2 rounded-full bg-blue-600" aria-label={t('task.unread')} title={t('task.unread')} />}
    </span>
  )
}

export function CompleteCheckbox({ task }: { task: Task }) {
  const t = useT()
  const toggleTaskComplete = useTaskStore((s) => s.toggleTaskComplete)
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={task.is_completed}
      aria-label={t(task.is_completed ? 'task.markIncomplete' : 'task.markComplete')}
      onClick={(e) => {
        e.stopPropagation()
        toggleTaskComplete(task.id)
      }}
      // Keep Space/Enter on the checkbox from opening the task or picking it up for dragging.
      onKeyDown={(e) => e.stopPropagation()}
      className={`flex size-[18px] shrink-0 items-center justify-center rounded-full border transition-colors ${
        task.is_completed
          ? 'border-emerald-600 bg-emerald-600 text-white'
          : 'border-neutral-300 text-transparent hover:border-emerald-600 hover:text-emerald-600'
      }`}
    >
      <Check className="size-3" strokeWidth={3} aria-hidden />
    </button>
  )
}

export function ProjectPills({ projects }: { projects: string[] }) {
  const t = useT()
  if (projects.length === 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-neutral-100 px-2 py-0.5 text-xs text-neutral-600">
        <Lock className="size-3" aria-hidden />
        {t('task.private')}
      </span>
    )
  }
  return (
    <>
      {projects.map((p) => (
        <span
          key={p}
          className={`max-w-32 truncate rounded-full px-2 py-0.5 text-xs font-medium ${projectColor(p)}`}
        >
          {p}
        </span>
      ))}
    </>
  )
}

/** Due date label: green for today, red when overdue, grey once the task is completed. */
export function DueDate({ task, className = '' }: { task: Task; className?: string }) {
  const t = useT()
  const locale = useDateLocale()
  if (!task.due_date) return null
  const date = parseISO(task.due_date)
  const diff = differenceInCalendarDays(date, new Date())
  const text =
    diff === 0
      ? t('date.today')
      : diff === 1
        ? t('date.tomorrow')
        : diff === -1
          ? t('date.yesterday')
          : format(date, t(isThisYear(date) ? 'date.short' : 'date.long'), { locale })
  const color = task.is_completed
    ? 'text-neutral-400'
    : diff < 0
      ? 'text-red-600 dark:text-red-400'
      : diff === 0
        ? 'text-emerald-700 dark:text-emerald-400'
        : 'text-neutral-500'

  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap text-xs ${color} ${className}`}>
      <Calendar className="size-3.5" aria-hidden />
      {text}
      {task.repeat && !task.is_completed && (
        <span role="img" aria-label={describeRepeat(task.repeat, t, locale)} title={describeRepeat(task.repeat, t, locale)}>
          <Repeat className="size-3" aria-hidden />
        </span>
      )}
    </span>
  )
}

export function AssigneeChip({ name }: { name: string | null }) {
  const t = useT()
  if (!name) return null
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('')
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5 text-xs text-neutral-600" title={t('task.assignedTo', { name })}>
      <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-neutral-200 text-[10px] font-semibold text-neutral-700">
        {initials}
      </span>
      <span className="truncate">{name}</span>
    </span>
  )
}
