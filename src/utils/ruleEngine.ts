import { addDays, isAfter, isBefore, isSameDay, parseISO, startOfDay } from 'date-fns'
import type { Translate } from '../i18n/translations'
import type { Rule, RuleAction, RuleCondition, Section, Task, TaskPatch } from '../types/task'

/** A change the engine wants to make to one task. Pure data: the store applies and syncs it. */
export interface RuleEffect {
  taskId: string
  ruleId: string
  patch: TaskPatch
}

function dueDate(task: Task): Date | null {
  return task.due_date ? startOfDay(parseISO(task.due_date)) : null
}

export function matchesCondition(task: Task, condition: RuleCondition, now: Date): boolean {
  if (condition.type === 'is_completed') return task.is_completed
  // Every other condition is about work still to do.
  if (task.is_completed) return false

  const today = startOfDay(now)
  const due = dueDate(task)

  switch (condition.type) {
    case 'due_today':
      return due !== null && isSameDay(due, today)
    case 'overdue':
      return due !== null && isBefore(due, today)
    case 'due_within_days': {
      if (due === null) return false
      const last = addDays(today, condition.days)
      return isAfter(due, today) && !isAfter(due, last)
    }
    case 'has_project':
      return task.projects.includes(condition.project)
  }
}

/** Whether an action can do anything for tasks matching this condition. */
export function isUsefulCombination(condition: RuleCondition, action: RuleAction): boolean {
  return !(condition.type === 'is_completed' && action.type === 'mark_complete')
}

/** Returns the patch a rule's action would apply, or null when it would change nothing. */
function actionPatch(task: Task, rule: Rule, sectionIds: Set<string>, now: Date): TaskPatch | null {
  const { action } = rule
  switch (action.type) {
    case 'move_to_section':
      if (!sectionIds.has(action.section_id) || task.section_id === action.section_id) return null
      return { section_id: action.section_id }
    case 'mark_complete':
      if (task.is_completed) return null
      return { is_completed: true, completed_at: now.toISOString(), is_unread: false }
  }
}

/**
 * Evaluates enabled rules against tasks. For each task the first matching rule (by position) wins.
 * Completed tasks only match `is_completed` rules. Unread tasks still waiting in the intake
 * section are left alone until someone opens them.
 * Pass `onlyTaskIds` to evaluate a subset (e.g. the task that was just updated).
 */
export function evaluateRules(
  tasks: Task[],
  rules: Rule[],
  sections: Section[],
  now: Date = new Date(),
  onlyTaskIds?: Set<string>,
): RuleEffect[] {
  const active = rules.filter((r) => r.enabled).sort((a, b) => a.position - b.position)
  if (active.length === 0) return []

  const sectionIds = new Set(sections.map((s) => s.id))
  const lockedIds = new Set(sections.filter((s) => s.is_locked).map((s) => s.id))
  const effects: RuleEffect[] = []

  for (const task of tasks) {
    if (onlyTaskIds && !onlyTaskIds.has(task.id)) continue
    if (task.is_unread && lockedIds.has(task.section_id)) continue

    const rule = active.find((r) => matchesCondition(task, r.condition, now))
    if (!rule) continue

    const patch = actionPatch(task, rule, sectionIds, now)
    if (patch) effects.push({ taskId: task.id, ruleId: rule.id, patch })
  }

  return effects
}

/** Human-readable condition, in the current interface language. */
export function describeCondition(condition: RuleCondition, t: Translate): string {
  switch (condition.type) {
    case 'due_within_days':
      return t('rules.cond.due_within_days', { count: condition.days })
    case 'has_project':
      return t('rules.cond.has_project', { project: condition.project })
    default:
      return t(`rules.cond.${condition.type}`)
  }
}
