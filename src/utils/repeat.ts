import {
  addDays,
  addMonths,
  addYears,
  differenceInCalendarDays,
  endOfMonth,
  format,
  getDate,
  getISODay,
  parseISO,
  startOfDay,
  startOfISOWeek,
  startOfMonth,
  type Locale,
} from 'date-fns'
import type { Translate } from '../i18n/translations'
import type { Repeat, Task } from '../types/task'

const toDay = (date: Date) => format(date, 'yyyy-MM-dd')

type Weekly = Extract<Repeat, { type: 'weekly' }>
type Monthly = Extract<Repeat, { type: 'monthly_day' | 'monthly_weekday' }>

/** The one day in `month` that a monthly repeat falls on. */
function dayInMonth(repeat: Monthly, month: Date): Date {
  const first = startOfMonth(month)
  const last = startOfDay(endOfMonth(month))
  if (repeat.type === 'monthly_day') {
    // Day 31 in a shorter month means its last day.
    const day = repeat.day === 'last' ? getDate(last) : Math.min(repeat.day, getDate(last))
    return addDays(first, day - 1)
  }
  if (repeat.nth === 'last') return addDays(last, -((getISODay(last) - repeat.weekday + 7) % 7))
  return addDays(first, ((repeat.weekday - getISODay(first) + 7) % 7) + (repeat.nth - 1) * 7)
}

/** Whether `date` is a ticked weekday in a week that counts, starting from the week of `due`. */
function isWeeklyDay(repeat: Weekly, date: Date, due: Date): boolean {
  const weeks = Math.round(differenceInCalendarDays(startOfISOWeek(date), startOfISOWeek(due)) / 7)
  return repeat.days.includes(getISODay(date)) && weeks % (repeat.every ?? 1) === 0
}

/** Due date for a task that is given a repeat before it has a date: the first match from today. */
export function firstDueDate(repeat: Repeat, now: Date): string {
  const today = startOfDay(now)
  switch (repeat.type) {
    case 'weekly': {
      const offset = [0, 1, 2, 3, 4, 5, 6].find((i) => repeat.days.includes(getISODay(addDays(today, i))))
      return toDay(addDays(today, offset ?? 0))
    }
    case 'monthly_day':
    case 'monthly_weekday': {
      const thisMonth = dayInMonth(repeat, today)
      return toDay(thisMonth >= today ? thisMonth : dayInMonth(repeat, addMonths(startOfMonth(today), 1)))
    }
    default:
      return toDay(today)
  }
}

/**
 * Due date of the task that follows one due on `due` and completed at `now`. Dates already missed
 * are skipped, so finishing a long-overdue task doesn't produce another overdue one. A monthly
 * repeat always moves on to a later month, even if `due` was a few days before the usual day.
 */
export function nextDueDate(repeat: Repeat, due: string, now: Date): string {
  const dueDate = parseISO(due)
  const today = startOfDay(now)
  switch (repeat.type) {
    case 'after_completion':
      return toDay(addDays(today, repeat.days))
    case 'daily':
    case 'weekly': {
      let date = addDays(dueDate, 1)
      if (date < today) date = today
      if (repeat.type === 'daily' || repeat.days.length === 0) return toDay(date)
      while (!isWeeklyDay(repeat, date, dueDate)) date = addDays(date, 1)
      return toDay(date)
    }
    case 'yearly': {
      let years = 1
      while (addYears(dueDate, years) < today) years++
      return toDay(addYears(dueDate, years))
    }
    case 'monthly_day':
    case 'monthly_weekday': {
      const every = repeat.every ?? 1
      let month = addMonths(startOfMonth(dueDate), every)
      while (dayInMonth(repeat, month) < today) month = addMonths(month, every)
      return toDay(dayInMonth(repeat, month))
    }
  }
}

/**
 * Id of the task that follows this one: `abc`, `abc~2`, `abc~3`. It depends only on the finished
 * task, so two people completing the same task at once create one follow-up, not two.
 */
export function nextTaskId(id: string): string {
  const match = /^(.*)~(\d+)$/.exec(id)
  return match ? `${match[1]}~${Number(match[2]) + 1}` : `${id}~2`
}

/** The setting without the section remembered by the store. */
function withoutHome(repeat: Repeat): Repeat {
  const copy = { ...repeat }
  delete copy.home_section_id
  return copy
}

/** Forgets the section a rule moved the task from, once someone moves it by hand. */
export const forgetHome = (repeat: Task['repeat']): Task['repeat'] => repeat && withoutHome(repeat)

/**
 * The open task that follows a completed repeating one, or null if the task doesn't repeat.
 * If a rule moved the task (e.g. to "Do today"), the next one starts back where it came from.
 */
export function buildNextTask(task: Task, tasks: Task[], sectionIds: Set<string>, now: Date): Task | null {
  if (!task.repeat || !task.due_date) return null
  const home = task.repeat.home_section_id
  const section_id = home && sectionIds.has(home) ? home : task.section_id
  const created_at = now.toISOString()
  return {
    ...task,
    id: nextTaskId(task.id),
    section_id,
    position:
      section_id === task.section_id
        ? task.position
        : tasks.reduce((m, t) => (t.section_id === section_id ? Math.max(m, t.position) : m), -1) + 1,
    due_date: nextDueDate(task.repeat, task.due_date, now),
    repeat: withoutHome(task.repeat),
    is_completed: false,
    completed_at: null,
    is_unread: false,
    created_at,
    updated_at: created_at,
  }
}

/** Whether nobody has worked on or edited the follow-up since `completed` created it. */
export function isUntouchedNext(next: Task, completed: Task): boolean {
  if (next.is_completed || !next.repeat || !completed.repeat || !completed.due_date) return false
  const finished = completed.completed_at ? parseISO(completed.completed_at) : new Date()
  // The database drops undefined keys and may reorder the rest, so compare them sorted.
  const setting = (repeat: Repeat) =>
    Object.entries(withoutHome(repeat))
      .filter(([, value]) => value !== undefined)
      .sort()
  const content = (t: Task, repeat: Repeat) =>
    JSON.stringify([t.title, t.description, t.assignee, t.projects, setting(repeat)])
  return (
    next.due_date === nextDueDate(completed.repeat, completed.due_date, finished) &&
    content(next, next.repeat) === content(completed, completed.repeat)
  )
}

/** Weekday name for 1 (Monday) to 7 (Sunday), in the interface language. */
export function weekdayName(weekday: number, locale: Locale, width: 'short' | 'long'): string {
  // 1 January 2024 was a Monday.
  return format(new Date(2024, 0, weekday), width === 'short' ? 'cccccc' : 'cccc', { locale })
}

/** Human-readable repeat, in the current interface language. */
export function describeRepeat(repeat: Repeat, t: Translate, locale: Locale): string {
  switch (repeat.type) {
    case 'daily':
      return t('repeat.everyDay')
    case 'yearly':
      return t('repeat.everyYear')
    case 'after_completion':
      return t('repeat.afterCompletion', { count: repeat.days })
    case 'weekly':
      return t('repeat.desc', {
        every: t('repeat.everyWeeks', { count: repeat.every ?? 1 }),
        when: [...repeat.days].sort().map((d) => weekdayName(d, locale, 'short')).join(', '),
      })
    case 'monthly_day':
      return t('repeat.desc', {
        every: t('repeat.everyMonths', { count: repeat.every ?? 1 }),
        when: repeat.day === 'last' ? t('repeat.desc.lastDay') : t('repeat.desc.day', { day: repeat.day }),
      })
    case 'monthly_weekday':
      return t('repeat.desc', {
        every: t('repeat.everyMonths', { count: repeat.every ?? 1 }),
        when: `${t(`repeat.nth.${repeat.nth}`)} ${weekdayName(repeat.weekday, locale, 'long')}`,
      })
  }
}
