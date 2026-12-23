/** A workspace is identified only by its slug from `?board=<slug>`. */
export type BoardId = string

export interface Section {
  id: string
  board_id: BoardId
  name: string
  /** Order of the section in both List and Board views (ascending). */
  position: number
  /** The "Recently assigned" intake section is locked: it cannot be renamed, moved or deleted. */
  is_locked: boolean
  is_collapsed: boolean
  created_at: string
}

/** Which weekday of the month: the 1st to 4th, or the last. */
export type MonthNth = 1 | 2 | 3 | 4 | 'last'

/**
 * How a task repeats. Weekdays are 1 (Monday) to 7 (Sunday). `every: 2` means every second week
 * or month; leaving it out means every one.
 */
export type Repeat = (
  | { type: 'daily' }
  | { type: 'weekly'; days: number[]; every?: number }
  | { type: 'monthly_day'; day: number | 'last'; every?: number }
  | { type: 'monthly_weekday'; nth: MonthNth; weekday: number; every?: number }
  /** On the due date's day each year. */
  | { type: 'yearly' }
  /** Counted from the day the task is completed, not from its due date. */
  | { type: 'after_completion'; days: number }
) & {
  /** Set by the store when a rule moves the task: the section where the next one starts. */
  home_section_id?: string
}

export interface Task {
  id: string
  board_id: BoardId
  section_id: string
  title: string
  description: string
  /** Order within its section (ascending). */
  position: number
  /** Calendar date as `yyyy-MM-dd`, or null when there is no due date. */
  due_date: string | null
  /**
   * Null or missing when the task doesn't repeat. Completing a repeating task adds the next one.
   * New tasks leave it out, so that saving works on a database without the column
   * (`supabase/repeating-tasks`).
   */
  repeat?: Repeat | null
  is_completed: boolean
  completed_at: string | null
  /** Empty array = Private task. Otherwise the project chips shown on the task. */
  projects: string[]
  /** Display name of the person the task is assigned to. */
  assignee: string | null
  /** Display name of the person who assigned it (externally assigned tasks only). */
  assigned_by: string | null
  /** Blue dot: true until the task is opened in the Task Drawer. */
  is_unread: boolean
  created_at: string
  updated_at: string
}

/** Fields a caller may change through `updateTask`. */
export type TaskPatch = Partial<
  Omit<Task, 'id' | 'board_id' | 'created_at' | 'updated_at'>
>

export type RuleCondition =
  | { type: 'due_today' }
  | { type: 'overdue' }
  /** Due between tomorrow and `days` days from today (inclusive). */
  | { type: 'due_within_days'; days: number }
  | { type: 'has_project'; project: string }
  /** The only condition that matches completed tasks; all others match open tasks only. */
  | { type: 'is_completed' }

export type RuleAction =
  | { type: 'move_to_section'; section_id: string }
  | { type: 'mark_complete' }

export interface Rule {
  id: string
  board_id: BoardId
  name: string
  enabled: boolean
  /** Rules are evaluated in ascending position; the first matching rule wins for a task. */
  position: number
  condition: RuleCondition
  action: RuleAction
  created_at: string
}

/**
 * A project saved on its own, so it can exist before any task uses it.
 * The full project list is these names plus every name found in tasks' `projects` arrays.
 */
export interface ProjectRow {
  id: string
  board_id: BoardId
  name: string
  created_at: string
}

/** What the main area shows: the whole personal workspace, or one project's tasks. */
export type ActiveView = 'my_tasks' | { project: string }

export type LoadStatus = 'idle' | 'loading' | 'ready' | 'error'
