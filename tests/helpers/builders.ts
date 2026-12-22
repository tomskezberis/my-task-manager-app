import type { Rule, RuleAction, RuleCondition, Section, Task } from '../../src/types/task'

export const BOARD = 'board-a'
const CREATED = '2026-03-01T08:00:00.000Z'

export const section = (id: string, position: number, fields: Partial<Section> = {}): Section => ({
  id,
  board_id: BOARD,
  name: id,
  position,
  is_locked: false,
  is_collapsed: false,
  created_at: CREATED,
  ...fields,
})

export const task = (id: string, section_id: string, fields: Partial<Task> = {}): Task => ({
  id,
  board_id: BOARD,
  section_id,
  title: id,
  description: '',
  position: 0,
  due_date: null,
  is_completed: false,
  completed_at: null,
  projects: [],
  assignee: null,
  assigned_by: null,
  is_unread: false,
  created_at: CREATED,
  updated_at: CREATED,
  ...fields,
})

export const rule = (
  id: string,
  condition: RuleCondition,
  action: RuleAction,
  fields: Partial<Rule> = {},
): Rule => ({
  id,
  board_id: BOARD,
  name: id,
  enabled: true,
  position: 0,
  condition,
  action,
  created_at: CREATED,
  ...fields,
})

export const moveTo = (section_id: string): RuleAction => ({ type: 'move_to_section', section_id })
