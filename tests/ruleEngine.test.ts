import { describe, expect, it } from 'vitest'
import { evaluateRules, isUsefulCombination, matchesCondition } from '../src/utils/ruleEngine'
import type { RuleCondition } from '../src/types/task'
import { moveTo, rule, section, task } from './helpers/builders'

const now = new Date(2026, 2, 11, 10, 0)
const sections = [section('intake', 0, { is_locked: true }), section('today', 1), section('later', 2)]
const due = (due_date: string | null, fields = {}) => task('t', 'later', { due_date, ...fields })

describe('matchesCondition', () => {
  const cases: [string, RuleCondition, string | null, boolean][] = [
    ['due today', { type: 'due_today' }, '2026-03-11', true],
    ['due yesterday is not due today', { type: 'due_today' }, '2026-03-10', false],
    ['due tomorrow is not due today', { type: 'due_today' }, '2026-03-12', false],
    ['no date is not due today', { type: 'due_today' }, null, false],
    ['due yesterday is overdue', { type: 'overdue' }, '2026-03-10', true],
    ['due today is not overdue', { type: 'overdue' }, '2026-03-11', false],
    ['no date is not overdue', { type: 'overdue' }, null, false],
    ['within 3 days excludes today', { type: 'due_within_days', days: 3 }, '2026-03-11', false],
    ['within 3 days includes tomorrow', { type: 'due_within_days', days: 3 }, '2026-03-12', true],
    ['within 3 days includes the third day', { type: 'due_within_days', days: 3 }, '2026-03-14', true],
    ['within 3 days excludes the fourth day', { type: 'due_within_days', days: 3 }, '2026-03-15', false],
    ['no date is not within 3 days', { type: 'due_within_days', days: 3 }, null, false],
  ]
  it.each(cases)('%s', (_name, condition, date, expected) => {
    expect(matchesCondition(due(date), condition, now)).toBe(expected)
  })

  it('uses the whole local calendar day, from just after midnight to just before', () => {
    for (const at of [new Date(2026, 2, 11, 0, 0, 1), new Date(2026, 2, 11, 23, 59, 59)]) {
      expect(matchesCondition(due('2026-03-11'), { type: 'due_today' }, at)).toBe(true)
      expect(matchesCondition(due('2026-03-11'), { type: 'overdue' }, at)).toBe(false)
    }
  })

  it('counts days correctly over a clock change and a year end', () => {
    const week: RuleCondition = { type: 'due_within_days', days: 7 }
    expect(matchesCondition(due('2026-04-03'), week, new Date(2026, 2, 27, 23, 30))).toBe(true)
    expect(matchesCondition(due('2026-04-04'), week, new Date(2026, 2, 27, 23, 30))).toBe(false)
    expect(matchesCondition(due('2027-01-02'), week, new Date(2026, 11, 28, 9))).toBe(true)
  })

  it('matches a project by its exact name', () => {
    const tagged = task('t', 'later', { projects: ['Launch', 'Ops'] })
    expect(matchesCondition(tagged, { type: 'has_project', project: 'Ops' }, now)).toBe(true)
    expect(matchesCondition(tagged, { type: 'has_project', project: 'Op' }, now)).toBe(false)
  })

  it('matches completed tasks only with is_completed', () => {
    const done = due('2026-03-11', { is_completed: true, projects: ['Ops'] })
    expect(matchesCondition(done, { type: 'is_completed' }, now)).toBe(true)
    expect(matchesCondition(due(null), { type: 'is_completed' }, now)).toBe(false)
    expect(matchesCondition(done, { type: 'due_today' }, now)).toBe(false)
    expect(matchesCondition(done, { type: 'has_project', project: 'Ops' }, now)).toBe(false)
  })
})

describe('evaluateRules', () => {
  const dueToday = rule('due-today', { type: 'due_today' }, moveTo('today'))

  it('returns the move and leaves its inputs untouched', () => {
    const tasks = [Object.freeze(due('2026-03-11'))]
    expect(evaluateRules(tasks, [dueToday], sections, now)).toEqual([
      { taskId: 't', ruleId: 'due-today', patch: { section_id: 'today' } },
    ])
  })

  it('completes a task with a timestamp and clears its unread dot', () => {
    const complete = rule('r', { type: 'overdue' }, { type: 'mark_complete' })
    const [effect] = evaluateRules([due('2026-03-01', { is_unread: true })], [complete], sections, now)
    expect(effect.patch).toEqual({
      is_completed: true,
      completed_at: now.toISOString(),
      is_unread: false,
    })
  })

  it('applies only the first matching rule by position, whatever the array order', () => {
    const second = rule('second', { type: 'due_today' }, moveTo('intake'), { position: 5 })
    const first = rule('first', { type: 'due_today' }, moveTo('today'), { position: 1 })
    const effects = evaluateRules([due('2026-03-11')], [second, first], sections, now)
    expect(effects.map((e) => e.ruleId)).toEqual(['first'])
  })

  it('stops at the first match even when that rule has nothing to do', () => {
    const inToday = task('t', 'today', { due_date: '2026-03-11' })
    const later = rule('later', { type: 'due_today' }, moveTo('later'), { position: 1 })
    expect(evaluateRules([inToday], [dueToday, later], sections, now)).toEqual([])
  })

  it('ignores disabled rules', () => {
    const off = { ...dueToday, enabled: false }
    expect(evaluateRules([due('2026-03-11')], [off], sections, now)).toEqual([])
  })

  it('does nothing when the target section no longer exists', () => {
    const broken = rule('r', { type: 'due_today' }, moveTo('deleted'))
    expect(evaluateRules([due('2026-03-11')], [broken], sections, now)).toEqual([])
  })

  it('leaves unread tasks in the intake section until they are opened', () => {
    const unread = task('t', 'intake', { due_date: '2026-03-11', is_unread: true })
    expect(evaluateRules([unread], [dueToday], sections, now)).toEqual([])
    expect(evaluateRules([{ ...unread, is_unread: false }], [dueToday], sections, now)).toHaveLength(1)
    expect(evaluateRules([{ ...unread, section_id: 'later' }], [dueToday], sections, now)).toHaveLength(1)
  })

  it('evaluates only the requested tasks', () => {
    const tasks = ['a', 'b'].map((id) => task(id, 'later', { due_date: '2026-03-11' }))
    const effects = evaluateRules(tasks, [dueToday], sections, now, new Set(['b']))
    expect(effects.map((e) => e.taskId)).toEqual(['b'])
  })
})

it('isUsefulCombination rejects only completing completed tasks', () => {
  expect(isUsefulCombination({ type: 'is_completed' }, { type: 'mark_complete' })).toBe(false)
  expect(isUsefulCombination({ type: 'is_completed' }, moveTo('later'))).toBe(true)
  expect(isUsefulCombination({ type: 'overdue' }, { type: 'mark_complete' })).toBe(true)
})
