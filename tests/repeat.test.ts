import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enUS, lv } from 'date-fns/locale'
import { makeTranslate } from '../src/i18n/translations'
import type { Repeat, Task } from '../src/types/task'
import { describeRepeat, firstDueDate, nextDueDate, nextTaskId } from '../src/utils/repeat'
import { BOARD, moveTo, rule, section, task } from './helpers/builders'
import { installFakeSupabase, type FakeSupabase } from './helpers/fakeSupabase'
import { openStore, settle, useFakeClock } from './helpers/loadStore'

const on = (day: string) => new Date(`${day}T10:00:00`)
const weekly = (...days: number[]): Repeat => ({ type: 'weekly', days })
const day = (d: number | 'last', every?: number): Repeat => ({ type: 'monthly_day', day: d, every })
const lastWednesday: Repeat = { type: 'monthly_weekday', nth: 'last', weekday: 3 }

describe('next due date', () => {
  it.each<[string, Repeat, string, string, string]>([
    // what, repeat, due, completed, next
    ['weekly, on time', weekly(1), '2026-12-28', '2026-12-28', '2027-01-04'],
    ['weekly, early', weekly(1), '2026-12-28', '2026-12-23', '2027-01-04'],
    ['weekly, next ticked day', weekly(1, 4), '2026-12-28', '2026-12-28', '2026-12-31'],
    ['weekly, missed dates skipped', weekly(1), '2026-12-07', '2026-12-23', '2026-12-28'],
    ['weekly, late but due again today', weekly(1), '2026-12-14', '2026-12-21', '2026-12-21'],
    ['every 2 weeks', { type: 'weekly', days: [1], every: 2 }, '2026-12-28', '2026-12-28', '2027-01-11'],
    ['every 2 weeks, two days', { type: 'weekly', days: [1, 4], every: 2 }, '2026-12-31', '2026-12-31', '2027-01-11'],
    ['every 2 weeks, missed', { type: 'weekly', days: [1], every: 2 }, '2026-12-07', '2026-12-23', '2027-01-04'],
    ['daily', { type: 'daily' }, '2026-12-23', '2026-12-23', '2026-12-24'],
    ['daily, missed', { type: 'daily' }, '2026-12-01', '2026-12-23', '2026-12-23'],
    ['last day, due just before it', day('last'), '2026-12-30', '2026-12-30', '2027-01-31'],
    ['last day of February', day('last'), '2027-01-31', '2027-01-31', '2027-02-28'],
    ['day 31 in a short month', day(31), '2027-01-31', '2027-01-31', '2027-02-28'],
    ['day 31 returns after a short month', day(31), '2027-02-28', '2027-02-28', '2027-03-31'],
    ['monthly, missed dates skipped', day(15), '2026-09-15', '2026-12-23', '2027-01-15'],
    ['every 3 months', day(1, 3), '2026-12-01', '2026-12-01', '2027-03-01'],
    ['last Wednesday', lastWednesday, '2026-12-30', '2026-12-30', '2027-01-27'],
    ['2nd Monday', { type: 'monthly_weekday', nth: 2, weekday: 1 }, '2026-12-14', '2026-12-14', '2027-01-11'],
    ['yearly', { type: 'yearly' }, '2026-12-24', '2026-12-23', '2027-12-24'],
    ['yearly, 29 February', { type: 'yearly' }, '2028-02-29', '2028-02-29', '2029-02-28'],
    ['after completion, late', { type: 'after_completion', days: 10 }, '2026-12-01', '2026-12-23', '2027-01-02'],
    ['across the clock change', weekly(1), '2026-03-23', '2026-03-23', '2026-03-30'],
  ])('%s', (_, repeat, due, completed, next) => {
    expect(nextDueDate(repeat, due, on(completed))).toBe(next)
  })

  it('starts on the first match from today when the task has no date', () => {
    expect(firstDueDate(weekly(3), on('2026-12-23'))).toBe('2026-12-23')
    expect(firstDueDate(weekly(1), on('2026-12-23'))).toBe('2026-12-28')
    expect(firstDueDate(day(15), on('2026-12-23'))).toBe('2027-01-15')
    expect(firstDueDate(day('last'), on('2026-12-23'))).toBe('2026-12-31')
  })
})

it('numbers the tasks of a series', () => {
  expect([nextTaskId('a'), nextTaskId('a~2'), nextTaskId('a~9')]).toEqual(['a~2', 'a~3', 'a~10'])
})

it('describes a repeat in both languages', () => {
  const [en, latvian] = [makeTranslate('en'), makeTranslate('lv')]
  expect(describeRepeat(lastWednesday, en, enUS)).toBe('Every month: last Wednesday')
  expect(describeRepeat(day('last', 3), en, enUS)).toBe('Every 3 months: last day')
  expect(describeRepeat(lastWednesday, latvian, lv)).toBe('Katru mēnesi: pēdējā trešdiena')
})

describe('in the store', () => {
  let server: FakeSupabase
  beforeEach(() => {
    useFakeClock() // Wednesday 11 March 2026
    localStorage.clear()
    server = installFakeSupabase()
  })
  afterEach(async () => {
    await settle()
    vi.useRealTimers()
  })

  const wednesdays = (fields: Partial<Task> = {}) =>
    task('t', 'later', { due_date: '2026-03-11', repeat: weekly(3), description: 'notes', projects: ['P'], ...fields })
  async function open(tasks: Task[], ...rules: ReturnType<typeof rule>[]) {
    server.put('sections', section('intake', 0, { is_locked: true }), section('today', 1), section('later', 2))
    server.put('tasks', ...tasks)
    server.put('rules', ...rules)
    const { state } = await openStore(`?board=${BOARD}`)
    await state().init()
    await settle()
    return state
  }
  const ids = () => server.db.tasks.map((t) => t.id).sort()

  it('adds the next task when one is completed, with the same details', async () => {
    const state = await open([wednesdays()])
    state().toggleTaskComplete('t')
    await settle()
    expect(server.row('tasks', 't')).toMatchObject({ is_completed: true })
    expect(server.row('tasks', 't~2')).toMatchObject({
      is_completed: false,
      completed_at: null,
      due_date: '2026-03-18',
      section_id: 'later',
      description: 'notes',
      projects: ['P'],
      repeat: weekly(3),
    })
    expect(state().tasks).toHaveLength(2)
  })

  it('takes the next task back when the completion is undone, and can complete again', async () => {
    const state = await open([wednesdays()])
    for (let i = 0; i < 3; i++) state().toggleTaskComplete('t')
    await settle()
    expect(ids()).toEqual(['t', 't~2'])
    state().toggleTaskComplete('t')
    await settle()
    expect(ids()).toEqual(['t'])
    expect(server.row('tasks', 't')).toMatchObject({ is_completed: false, repeat: weekly(3) })
  })

  it('keeps a next task that was edited, and ends the repeat on the reopened one', async () => {
    const state = await open([wednesdays()])
    state().toggleTaskComplete('t')
    state().updateTask('t~2', { title: 'Changed' })
    state().toggleTaskComplete('t')
    await settle()
    expect(ids()).toEqual(['t', 't~2'])
    expect(server.row('tasks', 't')).toMatchObject({ is_completed: false, repeat: null })
  })

  it('adds one next task when two people complete the same one', async () => {
    const one = await open([wednesdays()])
    const { state: two } = await openStore(`?board=${BOARD}`)
    await two().init()
    one().toggleTaskComplete('t')
    two().toggleTaskComplete('t')
    await settle()
    expect(ids()).toEqual(['t', 't~2'])
    expect([one().syncError, two().syncError]).toEqual([null, null])
  })

  it('does not complete the task when the next one cannot be saved', async () => {
    const state = await open([wednesdays()])
    server.failNext((r) => r.method === 'POST' && r.table === 'tasks')
    state().toggleTaskComplete('t')
    await settle()
    expect(state().syncError).not.toBeNull()
    expect(state().tasks).toMatchObject([{ id: 't', is_completed: false }])
  })

  it('starts the next task where it was before a rule moved it', async () => {
    const state = await open([wednesdays()], rule('r', { type: 'due_today' }, moveTo('today')))
    expect(server.row('tasks', 't')).toMatchObject({ section_id: 'today' })
    state().updateTask('t', { repeat: weekly(3, 5) }) // Editing the repeat doesn't forget it.
    state().toggleTaskComplete('t')
    await settle()
    expect(server.row('tasks', 't~2')).toMatchObject({ section_id: 'later', due_date: '2026-03-13', repeat: weekly(3, 5) })
    expect(server.row('tasks', 't~2')!.repeat).not.toHaveProperty('home_section_id')
  })

  it('adds the next task when a rule completes one', async () => {
    await open([wednesdays()], rule('r', { type: 'due_today' }, { type: 'mark_complete' }))
    expect(server.row('tasks', 't')).toMatchObject({ is_completed: true })
    expect(server.row('tasks', 't~2')).toMatchObject({ is_completed: false, due_date: '2026-03-18' })
  })

  it('gives a dateless task a date, and stops when the date is removed', async () => {
    const state = await open([task('t', 'later')])
    state().updateTask('t', { repeat: weekly(1) })
    await settle()
    expect(server.row('tasks', 't')).toMatchObject({ due_date: '2026-03-16', repeat: weekly(1) })
    state().updateTask('t', { due_date: null })
    await settle()
    expect(server.row('tasks', 't')).toMatchObject({ due_date: null, repeat: null })
  })

  it('never mentions the repeat column for ordinary tasks on a database without it', async () => {
    const state = await open([task('t', 'later', { due_date: '2026-03-11' })], rule('r', { type: 'due_today' }, moveTo('today')))
    const id = state().addTask('later', 'New')
    state().updateTask(id, { title: 'Renamed', due_date: '2026-03-20' })
    state().moveTask(id, 'today', 0)
    state().toggleTaskComplete(id)
    state().toggleTaskComplete(id)
    state().updateTask(id, { due_date: null })
    state().simulateAssignedTask()
    await settle()
    expect(server.writes().length).toBeGreaterThan(6)
    expect(JSON.stringify(server.writes())).not.toContain('repeat')
  })
})
