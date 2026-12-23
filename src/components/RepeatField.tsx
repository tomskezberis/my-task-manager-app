import { useEffect, useState } from 'react'
import { format, getDate, getISODay, parseISO } from 'date-fns'
import { useDateLocale, useT } from '../i18n/useT'
import { useTaskStore } from '../store/useTaskStore'
import type { MonthNth, Repeat, Task } from '../types/task'
import { nextDueDate, weekdayName } from '../utils/repeat'

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7]
const NTHS: MonthNth[] = [1, 2, 3, 4, 'last']
const INTERVALS = Array.from({ length: 12 }, (_, i) => i + 1)
const MAX_DAYS = 365
const MONTH_DAYS = Array.from({ length: 31 }, (_, i) => i + 1)

const selectClass =
  'rounded-md border border-neutral-200 bg-surface px-2 py-1 text-sm text-neutral-800 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500'

/** Repeat setting in the Task Drawer: the same choices as Asana's due date menu. */
export default function RepeatField({ id, task }: { id: string; task: Task }) {
  const t = useT()
  const locale = useDateLocale()
  const updateTask = useTaskStore((s) => s.updateTask)
  const repeat = task.repeat ?? null
  const save = (next: Repeat | null) => updateTask(task.id, { repeat: next })

  // New settings start from the due date, or from today when there is none.
  const base = task.due_date ? parseISO(task.due_date) : new Date()
  const nthOfBase = Math.ceil(getDate(base) / 7)
  const byDay: Repeat = { type: 'monthly_day', day: getDate(base) }
  const byWeekday: Repeat = {
    type: 'monthly_weekday',
    nth: nthOfBase > 4 ? 'last' : (nthOfBase as MonthNth),
    weekday: getISODay(base),
  }

  const isMonthly = repeat?.type === 'monthly_day' || repeat?.type === 'monthly_weekday'
  const kind = !repeat ? 'none' : isMonthly ? 'monthly' : repeat.type
  // Kept when switching between a day and a weekday. Left out when it is 1.
  const every = repeat && 'every' in repeat ? { every: repeat.every } : {}
  const changeKind = (value: string) => {
    if (value === 'weekly') save({ type: 'weekly', days: [getISODay(base)] })
    else if (value === 'monthly') save(byDay)
    else if (value === 'daily' || value === 'yearly') save({ type: value })
    else if (value === 'after_completion') save({ type: 'after_completion', days: 7 })
    else save(null)
  }

  const toggleDay = (weekday: number) => {
    if (repeat?.type !== 'weekly') return
    const days = repeat.days.includes(weekday)
      ? repeat.days.filter((d) => d !== weekday)
      : [...repeat.days, weekday].sort()
    if (days.length > 0) save({ ...repeat, days })
  }

  const day = repeat?.type === 'monthly_day' ? repeat : byDay
  const weekday = repeat?.type === 'monthly_weekday' ? repeat : byWeekday
  const parseNth = (value: string) => (value === 'last' ? 'last' : (Number(value) as MonthNth))

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap gap-2">
        <select id={id} value={kind} onChange={(e) => changeKind(e.target.value)} className={selectClass}>
          <option value="none">{t('repeat.none')}</option>
          <option value="daily">{t('repeat.daily')}</option>
          <option value="weekly">{t('repeat.weekly')}</option>
          <option value="monthly">{t('repeat.monthly')}</option>
          <option value="yearly">{t('repeat.yearly')}</option>
          <option value="after_completion">{t('repeat.periodically')}</option>
        </select>

        {(repeat?.type === 'weekly' || repeat?.type === 'monthly_day' || repeat?.type === 'monthly_weekday') && (
          <select
            aria-label={t('repeat.howOften')}
            value={repeat.every ?? 1}
            onChange={(e) => {
              const value = Number(e.target.value)
              save({ ...repeat, every: value === 1 ? undefined : value })
            }}
            className={selectClass}
          >
            {INTERVALS.map((n) => (
              <option key={n} value={n}>
                {t(repeat.type === 'weekly' ? 'repeat.everyWeeks' : 'repeat.everyMonths', { count: n })}
              </option>
            ))}
          </select>
        )}
      </div>

      {repeat?.type === 'after_completion' && (
        <DaysAfter days={repeat.days} onSave={(days) => save({ type: 'after_completion', days })} />
      )}

      {repeat?.type === 'weekly' && (
        <fieldset>
          <legend className="mb-1 text-xs text-neutral-500">{t('repeat.onDays')}</legend>
          <div className="flex gap-3">
            {WEEKDAYS.map((d) => {
              const checked = repeat.days.includes(d)
              return (
                <label key={d} className="flex cursor-pointer flex-col items-center gap-1 text-xs text-neutral-600">
                  <input
                    type="checkbox"
                    checked={checked}
                    // At least one day has to stay ticked. To stop repeating, use the menu above.
                    disabled={checked && repeat.days.length === 1}
                    onChange={() => toggleDay(d)}
                    aria-label={weekdayName(d, locale, 'long')}
                    className="size-4 accent-blue-600"
                  />
                  <span aria-hidden>{weekdayName(d, locale, 'short')}</span>
                </label>
              )
            })}
          </div>
        </fieldset>
      )}

      {kind === 'monthly' && (
        <fieldset className="space-y-2">
          <legend className="sr-only">{t('repeat.monthly')}</legend>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex min-w-20 cursor-pointer items-center gap-2 text-neutral-700">
              <input
                type="radio"
                name={`${id}-monthly`}
                checked={repeat?.type === 'monthly_weekday'}
                onChange={() => save({ ...byWeekday, ...every })}
                className="accent-blue-600"
              />
              {t('repeat.onThe')}
            </label>
            {weekday.type === 'monthly_weekday' && (
              <>
                <select
                  aria-label={t('repeat.whichWeek')}
                  value={weekday.nth}
                  onChange={(e) => save({ ...weekday, ...every, nth: parseNth(e.target.value) })}
                  className={selectClass}
                >
                  {NTHS.map((n) => (
                    <option key={n} value={n}>
                      {t(`repeat.nth.${n}`)}
                    </option>
                  ))}
                </select>
                <select
                  aria-label={t('repeat.whichWeekday')}
                  value={weekday.weekday}
                  onChange={(e) => save({ ...weekday, ...every, weekday: Number(e.target.value) })}
                  className={selectClass}
                >
                  {WEEKDAYS.map((d) => (
                    <option key={d} value={d}>
                      {weekdayName(d, locale, 'long')}
                    </option>
                  ))}
                </select>
              </>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex min-w-20 cursor-pointer items-center gap-2 text-neutral-700">
              <input
                type="radio"
                name={`${id}-monthly`}
                checked={repeat?.type === 'monthly_day'}
                onChange={() => save({ ...byDay, ...every })}
                className="accent-blue-600"
              />
              {t('repeat.onDay')}
            </label>
            {day.type === 'monthly_day' && (
              <select
                aria-label={t('repeat.whichDay')}
                value={day.day}
                onChange={(e) =>
                  save({ ...day, ...every, day: e.target.value === 'last' ? 'last' : Number(e.target.value) })
                }
                className={selectClass}
              >
                {MONTH_DAYS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
                <option value="last">{t('repeat.lastDay')}</option>
              </select>
            )}
          </div>
        </fieldset>
      )}

      {repeat && task.due_date && (
        <p className="text-xs text-neutral-500">
          {t('repeat.next', {
            date: format(parseISO(nextDueDate(repeat, task.due_date, new Date())), t('date.long'), { locale }),
          })}
        </p>
      )}
    </div>
  )
}

/** Number of days for "Periodically". Saves when leaving the field, and puts back an invalid number. */
function DaysAfter({ days, onSave }: { days: number; onSave: (days: number) => void }) {
  const t = useT()
  const [draft, setDraft] = useState(String(days))
  useEffect(() => setDraft(String(days)), [days])

  const commit = () => {
    const value = Number(draft)
    if (!Number.isInteger(value) || value < 1 || value > MAX_DAYS) setDraft(String(days))
    else if (value !== days) onSave(value)
  }

  return (
    <label className="flex items-center gap-2 text-neutral-700">
      <input
        type="number"
        min={1}
        max={MAX_DAYS}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        className={`${selectClass} w-20`}
      />
      {t('repeat.daysAfter')}
    </label>
  )
}
