import { create } from 'zustand'
import { addDays, format } from 'date-fns'
import type { SupabaseClient } from '@supabase/supabase-js'
import { subscribeToBoard, type RealtimeStatus, type RemoteChange } from '../lib/realtime'
import { requireSupabase } from '../lib/supabase'
import { applyTheme, readThemePreference, writeThemePreference, type ThemePreference } from '../lib/theme'
import { applyLanguage, readLanguage, writeLanguage } from '../i18n/language'
import type { Language, TranslationKey } from '../i18n/translations'
import { evaluateRules } from '../utils/ruleEngine'
import type {
  BoardId,
  ActiveView,
  LoadStatus,
  ProjectRow,
  Rule,
  RuleAction,
  RuleCondition,
  Section,
  Task,
  TaskPatch,
} from '../types/task'

// ---------------------------------------------------------------------------
// Board id (from ?board=<slug>) and local display name
// ---------------------------------------------------------------------------

export const DEFAULT_BOARD_ID = 'default-team'
const CURRENT_USER_KEY = 'my-tasks:currentUser'

export function getBoardIdFromUrl(search: string = window.location.search): BoardId {
  const raw = new URLSearchParams(search).get('board') ?? ''
  const slug = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64)
  return slug || DEFAULT_BOARD_ID
}

function readCurrentUser(): string | null {
  try {
    return localStorage.getItem(CURRENT_USER_KEY)?.trim() || null
  } catch {
    return null
  }
}

function writeCurrentUser(name: string | null) {
  try {
    if (name) localStorage.setItem(CURRENT_USER_KEY, name)
    else localStorage.removeItem(CURRENT_USER_KEY)
  } catch {
    // Storage can be unavailable (private mode, blocked cookies); the name just won't persist.
  }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

const nowIso = () => new Date().toISOString()
const day = (offset: number) => format(addDays(new Date(), offset), 'yyyy-MM-dd')

const byPosition = <T extends { position: number }>(a: T, b: T) => a.position - b.position

function maxPosition(items: { position: number }[]): number {
  return items.reduce((m, i) => Math.max(m, i.position), -1)
}

function normalizeTask(row: Task): Task {
  return { ...row, projects: row.projects ?? [], description: row.description ?? '' }
}

// ---------------------------------------------------------------------------
// Supabase sync: writes run one at a time, in the order the user made them
// ---------------------------------------------------------------------------

type DbResult = PromiseLike<{ error: { message: string } | null }>

let syncQueue: Promise<void> = Promise.resolve()
/** Writes queued or running. Live updates are held while this is above zero. */
let pendingWrites = 0

// ---------------------------------------------------------------------------
// Live updates (Supabase Realtime)
//
// Every write this tab makes comes back as a Realtime event a moment later, and so do
// teammates' writes. Applying our own echoes while newer local edits are still being saved
// would briefly show stale values, and applying anything mid-drag would move the list under
// the pointer. So incoming changes are held while this tab is saving, dragging or refreshing
// (plus a short grace period for late echoes), then applied together in server order. The
// final state equals the server's, and merges that change nothing are skipped.
// Remote changes never run the rules: the tab that made the change already did.
// ---------------------------------------------------------------------------

const ECHO_GRACE_MS = 1200
let dragging = false
let refreshing = false
let refreshWanted = false
let graceUntil = 0
let heldChanges: RemoteChange[] = []
let flushTimer: ReturnType<typeof setTimeout> | undefined
/** Identifies the live subscription, so status callbacks from a closed one are ignored. */
let liveToken: object | null = null
let stopChannel: (() => void) | null = null

const isHolding = () => pendingWrites > 0 || dragging || refreshing || Date.now() < graceUntil

/** Same row content? Timestamps are compared as instants (Postgres and JS format them differently). */
function sameRow(a: object, b: object): boolean {
  const left = a as Record<string, unknown>
  const right = b as Record<string, unknown>
  for (const key of Object.keys(right)) {
    const x = left[key]
    const y = right[key]
    if (key.endsWith('_at') && typeof x === 'string' && typeof y === 'string') {
      if (Date.parse(x) !== Date.parse(y)) return false
    } else if (JSON.stringify(x) !== JSON.stringify(y)) {
      return false
    }
  }
  return true
}

/** Upserts or removes one row by id. Returns the same array when nothing changes. */
function mergeRow<T extends { id: string }>(rows: T[], change: RemoteChange, toRow: (r: Record<string, unknown>) => T): T[] {
  if (change.type === 'delete') {
    return rows.some((r) => r.id === change.id) ? rows.filter((r) => r.id !== change.id) : rows
  }
  const row = toRow(change.row)
  const index = rows.findIndex((r) => r.id === row.id)
  if (index < 0) return [...rows, row]
  if (sameRow(rows[index], row)) return rows
  const next = rows.slice()
  next[index] = row
  return next
}

// ---------------------------------------------------------------------------
// Seed data for an empty board
// ---------------------------------------------------------------------------

/**
 * Seed rows use ids derived from the board id, so two clients opening a new board at the
 * same moment insert the same rows (and the second insert is ignored) instead of duplicates.
 */
function buildSeed(boardId: BoardId, currentUser: string | null) {
  const created_at = nowIso()
  const sid = (key: string) => `${boardId}:section:${key}`

  const sections: Section[] = [
    { id: sid('recently-assigned'), name: 'Recently assigned', position: 0, is_locked: true },
    { id: sid('do-today'), name: 'Do today', position: 1, is_locked: false },
    { id: sid('do-next-week'), name: 'Do next week', position: 2, is_locked: false },
    { id: sid('do-later'), name: 'Do later', position: 3, is_locked: false },
  ].map((s) => ({ ...s, board_id: boardId, is_collapsed: false, created_at }))

  const task = (
    n: number,
    fields: Pick<Task, 'section_id' | 'title' | 'position'> & Partial<Task>,
  ): Task => ({
    id: `${boardId}:task:seed-${n}`,
    board_id: boardId,
    description: '',
    due_date: null,
    is_completed: false,
    completed_at: null,
    projects: [],
    assignee: currentUser,
    assigned_by: null,
    is_unread: false,
    created_at,
    updated_at: created_at,
    ...fields,
  })

  const tasks: Task[] = [
    task(1, {
      section_id: sid('recently-assigned'),
      position: 0,
      title: 'Review the launch checklist before Thursday sync',
      description: 'Priya flagged three open items in the QA section. Leave comments inline.',
      due_date: day(2),
      projects: ['Launch'],
      assigned_by: 'Priya Shah',
      is_unread: true,
    }),
    task(2, {
      section_id: sid('do-today'),
      position: 0,
      title: 'Draft the onboarding email sequence',
      description: 'Three emails: welcome, first project tips, invite teammates.',
      due_date: day(0),
      projects: ['Launch', 'Marketing'],
    }),
    task(3, {
      section_id: sid('do-today'),
      position: 1,
      title: 'Reply to vendor contract questions',
      due_date: day(-1),
    }),
    task(4, {
      section_id: sid('do-next-week'),
      position: 0,
      title: 'Update the on-call runbook for the new alerting setup',
      due_date: day(6),
      projects: ['Ops'],
    }),
    task(5, {
      section_id: sid('do-later'),
      position: 0,
      title: 'Clean up old folders in the shared drive',
    }),
  ]

  const rule = (
    key: string,
    position: number,
    name: string,
    condition: RuleCondition,
    action: RuleAction,
  ): Rule => ({
    id: `${boardId}:rule:${key}`,
    board_id: boardId,
    name,
    enabled: true,
    position,
    condition,
    action,
    created_at,
  })

  const rules: Rule[] = [
    rule('due-today', 0, 'When due date is today → move to Do today', { type: 'due_today' }, {
      type: 'move_to_section',
      section_id: sid('do-today'),
    }),
    rule('overdue', 1, 'When a task is overdue → move to Do today', { type: 'overdue' }, {
      type: 'move_to_section',
      section_id: sid('do-today'),
    }),
  ]

  return { sections, tasks, rules }
}

async function fetchBoard(db: SupabaseClient, boardId: BoardId) {
  const [s, t, r, p] = await Promise.all([
    db.from('sections').select('*').eq('board_id', boardId).order('position'),
    db.from('tasks').select('*').eq('board_id', boardId).order('position'),
    db.from('rules').select('*').eq('board_id', boardId).order('position'),
    db.from('projects').select('*').eq('board_id', boardId).order('created_at'),
  ])
  const error = s.error ?? t.error ?? r.error
  if (error) throw new Error(error.message)
  // The projects table was added later. If it hasn't been created yet, keep the board usable:
  // projects still come from task tags, only empty projects can't be saved.
  if (p.error) console.warn('[load] projects table unavailable:', p.error.message)
  return {
    sections: (s.data ?? []) as Section[],
    tasks: ((t.data ?? []) as Task[]).map(normalizeTask),
    rules: (r.data ?? []) as Rule[],
    projectRows: p.error ? [] : ((p.data ?? []) as ProjectRow[]),
  }
}

async function seedBoard(db: SupabaseClient, boardId: BoardId, currentUser: string | null) {
  const seed = buildSeed(boardId, currentUser)
  // Sequential: tasks and rules reference sections.
  const steps: [string, Record<string, unknown>[]][] = [
    ['sections', seed.sections as unknown as Record<string, unknown>[]],
    ['tasks', seed.tasks as unknown as Record<string, unknown>[]],
    ['rules', seed.rules as unknown as Record<string, unknown>[]],
  ]
  for (const [table, rows] of steps) {
    const { error } = await db.from(table).upsert(rows, { onConflict: 'id', ignoreDuplicates: true })
    if (error) throw new Error(`Seeding ${table} failed: ${error.message}`)
  }
}

// ---------------------------------------------------------------------------
// Simulated external assignment
// ---------------------------------------------------------------------------

const ASSIGNERS = ['Priya Shah', 'Marcus Lee', 'Ana Costa', 'Jonas Weber', 'Sam Okafor']
const ASSIGNED_TEMPLATES: { title: string; projects: string[]; dueIn: number | null }[] = [
  { title: 'Sign off on the pricing page copy', projects: ['Launch', 'Marketing'], dueIn: 1 },
  { title: 'Rotate the staging database credentials', projects: ['Ops'], dueIn: 0 },
  { title: 'Give feedback on the Q3 roadmap draft', projects: [], dueIn: 4 },
  { title: 'Fix the broken link in the help center footer', projects: ['Support'], dueIn: 2 },
  { title: 'Confirm headcount for the team offsite', projects: [], dueIn: 7 },
  { title: 'Review incident report from last Tuesday', projects: ['Ops'], dueIn: null },
]

const pick = <T,>(items: T[]): T => items[Math.floor(Math.random() * items.length)]

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

/** What the failed write was doing (a translation key) and the server's message. */
export type SyncAction = Extract<TranslationKey, `sync.${string}`>
export interface SyncError {
  action: SyncAction
  message: string
}

export interface RuleRunResult {
  /** Tasks moved to another section. */
  moved: number
  /** Tasks marked complete. */
  completed: number
}

export interface NewRule {
  name: string
  condition: RuleCondition
  action: RuleAction
  enabled?: boolean
}

export type ViewMode = 'list' | 'board'
export type SortBy = 'manual' | 'dueDate' | 'title'

export interface TaskStore {
  boardId: BoardId
  sections: Section[]
  tasks: Task[]
  rules: Rule[]
  status: LoadStatus
  /** Load error (the board could not be fetched or seeded). */
  error: string | null
  /** Last failed write; the store reloads from Supabase after one. */
  syncError: SyncError | null
  /** Live-update connection for this board. */
  realtimeStatus: RealtimeStatus
  /** Interface language, saved per device. */
  language: Language
  currentUser: string | null
  /** Saved projects (including empty ones). Use `allProjectNames` for the full list. */
  projectRows: ProjectRow[]
  /** My Tasks (everything) or a single project's tasks. */
  activeView: ActiveView
  sidebarOpen: boolean
  /** Light, dark, or follow the device. Saved per device in localStorage. */
  theme: ThemePreference
  /** Task shown in the Task Drawer. */
  openTaskId: string | null
  /** View settings, shared by List and Board views (local only, not synced). */
  viewMode: ViewMode
  showCompleted: boolean
  sortBy: SortBy

  init: () => Promise<void>
  refresh: () => Promise<void>
  setCurrentUser: (name: string | null) => void
  clearSyncError: () => void

  addSection: (name: string) => string
  renameSection: (id: string, name: string) => void
  deleteSection: (id: string) => void
  /** Pass section ids in the new order; the locked intake section always stays first. */
  reorderSections: (orderedIds: string[]) => void
  toggleSectionCollapsed: (id: string) => void

  addTask: (sectionId: string, title: string, fields?: TaskPatch) => string
  updateTask: (id: string, patch: TaskPatch) => void
  toggleTaskComplete: (id: string) => void
  deleteTask: (id: string) => void
  /** Moves a task to `toIndex` within `toSectionId` (same or another section). */
  moveTask: (id: string, toSectionId: string, toIndex: number) => void
  /** Opens the Task Drawer and clears the unread dot. */
  openTask: (id: string) => void
  closeTask: () => void
  setActiveView: (view: ActiveView) => void
  setSidebarOpen: (open: boolean) => void
  setTheme: (theme: ThemePreference) => void
  setLanguage: (language: Language) => void
  /**
   * Creates a project (or reuses one whose name differs only by case), opens it,
   * and returns its name. Returns null for an empty name.
   */
  createProject: (name: string) => string | null
  /** Removes the project and its tag from every task. The tasks themselves are kept. */
  deleteProject: (name: string) => void
  setViewMode: (mode: ViewMode) => void
  setShowCompleted: (show: boolean) => void
  setSortBy: (sortBy: SortBy) => void
  /** Adds an unread task "assigned by a teammate" to the top of Recently assigned. */
  simulateAssignedTask: () => string

  addRule: (rule: NewRule) => string
  updateRule: (id: string, patch: Partial<NewRule>) => void
  deleteRule: (id: string) => void
  /** Applies automation rules to all tasks, or only to `taskIds`, and reports what changed. */
  runRules: (taskIds?: string[]) => RuleRunResult

  /** Subscribes to live changes for the current board (replacing any earlier subscription). */
  startRealtime: () => void
  stopRealtime: () => void
  /** After the tab wakes up or comes back online: refresh, and reconnect if needed. */
  resyncRealtime: () => void
  /** While true, live changes are held so an active drag isn't disturbed. */
  setDragging: (dragging: boolean) => void
}

let initPromise: Promise<void> | null = null

export const useTaskStore = create<TaskStore>()((set, get) => {
  /** Queues a Supabase write. On failure, records the error and reloads server state. */
  const sync = (label: SyncAction, op: (db: SupabaseClient) => DbResult) => {
    pendingWrites++
    clearTimeout(flushTimer)
    flushTimer = undefined
    syncQueue = syncQueue.then(async () => {
      try {
        const { error } = await op(requireSupabase())
        if (error) throw new Error(error.message)
      } catch (e) {
        const message = e instanceof Error ? e.message : String(e)
        console.error(`[sync] ${label} failed:`, message)
        set({ syncError: { action: label, message } })
        await reload().catch(() => {})
      } finally {
        pendingWrites--
        if (pendingWrites === 0) {
          graceUntil = Date.now() + ECHO_GRACE_MS
          scheduleFlush()
        }
      }
    })
  }

  // -- Live updates ----------------------------------------------------------

  const scheduleFlush = () => {
    clearTimeout(flushTimer)
    flushTimer = undefined
    // Saving, dragging and refreshing call this again when they finish.
    if (pendingWrites > 0 || dragging || refreshing) return
    flushTimer = setTimeout(flush, Math.max(0, graceUntil - Date.now()))
  }

  const flush = () => {
    flushTimer = undefined
    if (isHolding()) return scheduleFlush()
    if (refreshWanted) return void silentRefresh()
    if (heldChanges.length === 0) return
    const changes = heldChanges
    heldChanges = []
    applyChanges(changes)
  }

  const applyChanges = (changes: RemoteChange[]) => {
    set((s) => {
      let { sections, tasks, rules, projectRows } = s
      for (const change of changes) {
        if (change.table === 'sections') sections = mergeRow(sections, change, (r) => r as unknown as Section)
        else if (change.table === 'tasks') tasks = mergeRow(tasks, change, (r) => normalizeTask(r as unknown as Task))
        else if (change.table === 'rules') rules = mergeRow(rules, change, (r) => r as unknown as Rule)
        else projectRows = mergeRow(projectRows, change, (r) => r as unknown as ProjectRow)
      }
      if (sections === s.sections && tasks === s.tasks && rules === s.rules && projectRows === s.projectRows) {
        return s
      }
      // Only board data changes. View, sort, filters, theme and language are left alone;
      // the task drawer closes only if its task was deleted.
      const openTaskId = s.openTaskId && tasks.some((t) => t.id === s.openTaskId) ? s.openTaskId : null
      return { sections, tasks, rules, projectRows, openTaskId }
    })
  }

  const receive = (change: RemoteChange) => {
    if (isHolding() || heldChanges.length > 0) {
      heldChanges.push(change)
      if (!flushTimer) scheduleFlush()
    } else {
      applyChanges([change])
    }
  }

  /** Re-reads the board without a loading state, e.g. after reconnecting. Waits for local saves and drags. */
  const silentRefresh = async () => {
    if (pendingWrites > 0 || dragging || refreshing) {
      refreshWanted = true
      return
    }
    refreshWanted = false
    refreshing = true
    try {
      const data = await fetchBoard(requireSupabase(), get().boardId)
      if (pendingWrites > 0 || dragging) {
        // A local edit started meanwhile, so this snapshot may predate it. Try again after.
        refreshWanted = true
      } else {
        set((s) => ({
          ...data,
          openTaskId: s.openTaskId && data.tasks.some((t) => t.id === s.openTaskId) ? s.openTaskId : null,
        }))
      }
    } catch (e) {
      console.warn('[realtime] refresh failed:', e instanceof Error ? e.message : e)
    } finally {
      refreshing = false
      // Changes held during the fetch are applied on top of the snapshot (they are idempotent).
      scheduleFlush()
    }
  }

  const reload = async () => {
    const data = await fetchBoard(requireSupabase(), get().boardId)
    set({ ...data, status: 'ready', error: null })
  }

  const upsertTasks = (label: SyncAction, rows: Task[]) => {
    if (rows.length > 0) sync(label, (db) => db.from('tasks').upsert(rows))
  }

  const intakeSection = () => get().sections.find((s) => s.is_locked)

  return {
    boardId: getBoardIdFromUrl(),
    sections: [],
    tasks: [],
    rules: [],
    status: 'idle',
    error: null,
    syncError: null,
    realtimeStatus: 'connecting',
    currentUser: readCurrentUser(),
    projectRows: [],
    activeView: 'my_tasks',
    sidebarOpen: typeof window === 'undefined' || window.matchMedia('(min-width: 768px)').matches,
    theme: readThemePreference(),
    language: readLanguage(),
    openTaskId: null,
    viewMode: 'list',
    showCompleted: false,
    sortBy: 'manual',

    // -- Loading -------------------------------------------------------------

    init: () => {
      // React StrictMode mounts effects twice; load (and seed) only once.
      initPromise ??= (async () => {
        const boardId = getBoardIdFromUrl()
        set({ boardId, status: 'loading', error: null })
        try {
          const db = requireSupabase()
          let data = await fetchBoard(db, boardId)
          if (data.sections.length === 0) {
            await seedBoard(db, boardId, get().currentUser)
            data = await fetchBoard(db, boardId)
          }
          set({ ...data, status: 'ready' })

          if (!data.sections.some((s) => s.is_locked)) {
            // Board exists but lost its intake section: put it back at the top.
            const intake: Section = {
              id: `${boardId}:section:recently-assigned`,
              board_id: boardId,
              name: 'Recently assigned',
              position: Math.min(0, ...data.sections.map((s) => s.position)) - 1,
              is_locked: true,
              is_collapsed: false,
              created_at: nowIso(),
            }
            set((st) => ({ sections: [intake, ...st.sections] }))
            sync('sync.restoreIntake', (db) => db.from('sections').upsert(intake))
          }

          get().runRules()
        } catch (e) {
          initPromise = null
          set({ status: 'error', error: e instanceof Error ? e.message : String(e) })
        }
      })()
      return initPromise
    },

    refresh: async () => {
      try {
        await reload()
      } catch (e) {
        set({ syncError: { action: 'sync.reload', message: e instanceof Error ? e.message : String(e) } })
      }
    },

    setCurrentUser: (name) => {
      const clean = name?.trim() || null
      writeCurrentUser(clean)
      set({ currentUser: clean })
    },

    clearSyncError: () => set({ syncError: null }),

    // -- Sections ------------------------------------------------------------

    addSection: (name) => {
      const section: Section = {
        id: newId(),
        board_id: get().boardId,
        name: name.trim() || 'Untitled section',
        position: maxPosition(get().sections) + 1,
        is_locked: false,
        is_collapsed: false,
        created_at: nowIso(),
      }
      set((s) => ({ sections: [...s.sections, section] }))
      sync('sync.addSection', (db) => db.from('sections').insert(section))
      return section.id
    },

    renameSection: (id, name) => {
      const section = get().sections.find((s) => s.id === id)
      const clean = name.trim()
      if (!section || section.is_locked || !clean || clean === section.name) return
      set((s) => ({ sections: s.sections.map((x) => (x.id === id ? { ...x, name: clean } : x)) }))
      sync('sync.renameSection', (db) => db.from('sections').update({ name: clean }).eq('id', id))
    },

    deleteSection: (id) => {
      const { sections, tasks } = get()
      const section = sections.find((s) => s.id === id)
      if (!section || section.is_locked) return

      // Keep the section's tasks: move them to the end of the nearest remaining section.
      const remaining = sections.filter((s) => s.id !== id).sort(byPosition)
      const fallback =
        [...remaining].reverse().find((s) => !s.is_locked && s.position < section.position) ??
        remaining.find((s) => !s.is_locked) ??
        remaining[0]
      let next = maxPosition(tasks.filter((t) => t.section_id === fallback.id)) + 1
      const updated_at = nowIso()
      const moved = tasks
        .filter((t) => t.section_id === id)
        .sort(byPosition)
        .map((t) => ({ ...t, section_id: fallback.id, position: next++, updated_at }))
      const movedById = new Map(moved.map((t) => [t.id, t]))

      set((s) => ({
        sections: s.sections.filter((x) => x.id !== id),
        tasks: s.tasks.map((t) => movedById.get(t.id) ?? t),
      }))
      upsertTasks('sync.moveOutOfDeleted', moved)
      sync('sync.deleteSection', (db) => db.from('sections').delete().eq('id', id))
    },

    reorderSections: (orderedIds) => {
      const byId = new Map(get().sections.map((s) => [s.id, s]))
      const ordered = orderedIds.map((id) => byId.get(id)).filter((s): s is Section => !!s)
      // Include any section the caller left out, keeping its relative order.
      for (const s of [...byId.values()].sort(byPosition)) if (!ordered.includes(s)) ordered.push(s)
      const locked = ordered.filter((s) => s.is_locked)
      const result = [...locked, ...ordered.filter((s) => !s.is_locked)].map((s, position) => ({
        ...s,
        position,
      }))
      const changed = result.filter((s) => byId.get(s.id)!.position !== s.position)
      if (changed.length === 0) return
      set({ sections: result })
      sync('sync.reorderSections', (db) => db.from('sections').upsert(changed))
    },

    toggleSectionCollapsed: (id) => {
      const section = get().sections.find((s) => s.id === id)
      if (!section) return
      const is_collapsed = !section.is_collapsed
      set((s) => ({ sections: s.sections.map((x) => (x.id === id ? { ...x, is_collapsed } : x)) }))
      sync('sync.collapseSection', (db) => db.from('sections').update({ is_collapsed }).eq('id', id))
    },

    // -- Tasks ---------------------------------------------------------------

    addTask: (sectionId, title, fields = {}) => {
      const { boardId, currentUser, tasks } = get()
      const created_at = nowIso()
      const task: Task = {
        id: newId(),
        board_id: boardId,
        section_id: sectionId,
        title: title.trim() || 'Untitled task',
        description: '',
        position: maxPosition(tasks.filter((t) => t.section_id === sectionId)) + 1,
        due_date: null,
        is_completed: false,
        completed_at: null,
        projects: [], // Tasks created in My Tasks start private.
        assignee: currentUser,
        assigned_by: null,
        is_unread: false,
        created_at,
        updated_at: created_at,
        ...fields,
      }
      set((s) => ({ tasks: [...s.tasks, task] }))
      sync('sync.addTask', (db) => db.from('tasks').insert(task))
      get().runRules([task.id])
      return task.id
    },

    updateTask: (id, patch) => {
      const task = get().tasks.find((t) => t.id === id)
      if (!task) return
      const full: TaskPatch & { updated_at: string } = { ...patch, updated_at: nowIso() }
      if (patch.is_completed !== undefined && patch.is_completed !== task.is_completed) {
        full.completed_at = patch.is_completed ? full.updated_at : null
      }
      // A finished task needs no attention, so it shouldn't keep the unread dot or the "new" badge.
      if (full.is_completed && task.is_unread) full.is_unread = false
      set((s) => ({ tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...full } : t)) }))
      sync('sync.updateTask', (db) => db.from('tasks').update(full).eq('id', id))
      get().runRules([id])
    },

    toggleTaskComplete: (id) => {
      const task = get().tasks.find((t) => t.id === id)
      if (task) get().updateTask(id, { is_completed: !task.is_completed })
    },

    deleteTask: (id) => {
      if (!get().tasks.some((t) => t.id === id)) return
      set((s) => ({
        tasks: s.tasks.filter((t) => t.id !== id),
        openTaskId: s.openTaskId === id ? null : s.openTaskId,
      }))
      sync('sync.deleteTask', (db) => db.from('tasks').delete().eq('id', id))
    },

    moveTask: (id, toSectionId, toIndex) => {
      const { tasks, sections } = get()
      const task = tasks.find((t) => t.id === id)
      if (!task || !sections.some((s) => s.id === toSectionId)) return

      const fromSectionId = task.section_id
      const target = tasks
        .filter((t) => t.section_id === toSectionId && t.id !== id)
        .sort(byPosition)
      const index = Math.max(0, Math.min(toIndex, target.length))
      target.splice(index, 0, { ...task, section_id: toSectionId })

      const source =
        fromSectionId === toSectionId
          ? []
          : tasks.filter((t) => t.section_id === fromSectionId && t.id !== id).sort(byPosition)

      // Renumber both affected sections; only write rows whose section or position changed.
      const updated_at = nowIso()
      const original = new Map(tasks.map((t) => [t.id, t]))
      const changed: Task[] = []
      for (const list of [target, source]) {
        list.forEach((t, position) => {
          const before = original.get(t.id)!
          if (before.position !== position || before.section_id !== t.section_id) {
            changed.push({ ...t, position, updated_at })
          }
        })
      }
      if (changed.length === 0) return

      const changedById = new Map(changed.map((t) => [t.id, t]))
      set((s) => ({ tasks: s.tasks.map((t) => changedById.get(t.id) ?? t) }))
      upsertTasks('sync.moveTask', changed)
    },

    openTask: (id) => {
      set({ openTaskId: id })
      if (get().tasks.find((t) => t.id === id)?.is_unread) get().updateTask(id, { is_unread: false })
    },

    closeTask: () => set({ openTaskId: null }),
    setActiveView: (activeView) => set({ activeView }),
    setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
    setLanguage: (language) => {
      writeLanguage(language)
      applyLanguage(language)
      set({ language })
    },
    setTheme: (theme) => {
      writeThemePreference(theme)
      applyTheme(theme)
      set({ theme })
    },

    createProject: (raw) => {
      const name = raw.trim().replace(/\s+/g, ' ')
      if (!name) return null
      const { boardId, tasks, projectRows } = get()
      const existing = allProjectNames(tasks, projectRows).find(
        (p) => p.toLowerCase() === name.toLowerCase(),
      )
      if (existing) {
        set({ activeView: { project: existing } })
        return existing
      }
      const row: ProjectRow = { id: newId(), board_id: boardId, name, created_at: nowIso() }
      set((s) => ({ projectRows: [...s.projectRows, row], activeView: { project: name } }))
      sync('sync.createProject', (db) =>
        db.from('projects').upsert(row, { onConflict: 'board_id,name', ignoreDuplicates: true }),
      )
      return name
    },

    deleteProject: (name) => {
      const { boardId, tasks, activeView } = get()
      const updated_at = nowIso()
      const untagged = tasks
        .filter((t) => t.projects.includes(name))
        .map((t) => ({ ...t, projects: t.projects.filter((p) => p !== name), updated_at }))
      const byId = new Map(untagged.map((t) => [t.id, t]))
      set((s) => ({
        tasks: s.tasks.map((t) => byId.get(t.id) ?? t),
        projectRows: s.projectRows.filter((r) => r.name !== name),
        activeView:
          typeof activeView === 'object' && activeView.project === name ? 'my_tasks' : activeView,
      }))
      upsertTasks('sync.untagProject', untagged)
      sync('sync.deleteProject', (db) =>
        db.from('projects').delete().eq('board_id', boardId).eq('name', name),
      )
    },

    setViewMode: (viewMode) => set({ viewMode }),
    setShowCompleted: (showCompleted) => set({ showCompleted }),
    setSortBy: (sortBy) => set({ sortBy }),

    simulateAssignedTask: () => {
      const { boardId, currentUser, tasks } = get()
      const intake = intakeSection()
      if (!intake) throw new Error('The Recently assigned section is missing.')

      const template = pick(ASSIGNED_TEMPLATES)
      const assigners = ASSIGNERS.filter((n) => n !== currentUser)
      const created_at = nowIso()
      const intakeTasks = tasks.filter((t) => t.section_id === intake.id)
      const task: Task = {
        id: newId(),
        board_id: boardId,
        section_id: intake.id,
        title: template.title,
        description: '',
        // Newest assignment goes to the top of the intake section.
        position: Math.min(0, ...intakeTasks.map((t) => t.position)) - 1,
        due_date: template.dueIn === null ? null : day(template.dueIn),
        is_completed: false,
        completed_at: null,
        projects: template.projects,
        assignee: currentUser,
        assigned_by: pick(assigners),
        is_unread: true,
        created_at,
        updated_at: created_at,
      }
      set((s) => ({ tasks: [...s.tasks, task] }))
      sync('sync.addAssigned', (db) => db.from('tasks').insert(task))
      return task.id
    },

    // -- Rules ---------------------------------------------------------------

    addRule: ({ name, condition, action, enabled = true }) => {
      const rule: Rule = {
        id: newId(),
        board_id: get().boardId,
        name: name.trim() || 'Untitled rule',
        enabled,
        position: maxPosition(get().rules) + 1,
        condition,
        action,
        created_at: nowIso(),
      }
      set((s) => ({ rules: [...s.rules, rule] }))
      sync('sync.addRule', (db) => db.from('rules').insert(rule))
      get().runRules()
      return rule.id
    },

    updateRule: (id, patch) => {
      if (!get().rules.some((r) => r.id === id)) return
      set((s) => ({ rules: s.rules.map((r) => (r.id === id ? { ...r, ...patch } : r)) }))
      sync('sync.updateRule', (db) => db.from('rules').update(patch).eq('id', id))
      get().runRules()
    },

    deleteRule: (id) => {
      if (!get().rules.some((r) => r.id === id)) return
      set((s) => ({ rules: s.rules.filter((r) => r.id !== id) }))
      sync('sync.deleteRule', (db) => db.from('rules').delete().eq('id', id))
    },

    runRules: (taskIds) => {
      const { tasks, rules, sections } = get()
      const effects = evaluateRules(
        tasks,
        rules,
        sections,
        new Date(),
        taskIds ? new Set(taskIds) : undefined,
      )
      const result: RuleRunResult = {
        moved: effects.filter((e) => e.patch.section_id !== undefined).length,
        completed: effects.filter((e) => e.patch.is_completed === true).length,
      }
      if (effects.length === 0) return result

      // Tasks moved by a rule go to the end of their new section.
      const nextPosition = new Map<string, number>()
      const updated_at = nowIso()
      const changed = effects.map(({ taskId, patch }) => {
        const task = tasks.find((t) => t.id === taskId)!
        const next: Task = { ...task, ...patch, updated_at }
        if (patch.section_id && patch.section_id !== task.section_id) {
          const sectionId = patch.section_id
          const pos =
            nextPosition.get(sectionId) ??
            maxPosition(tasks.filter((t) => t.section_id === sectionId)) + 1
          next.position = pos
          nextPosition.set(sectionId, pos + 1)
        }
        return next
      })

      const changedById = new Map(changed.map((t) => [t.id, t]))
      set((s) => ({ tasks: s.tasks.map((t) => changedById.get(t.id) ?? t) }))
      upsertTasks('sync.applyRules', changed)
      return result
    },

    // -- Live updates --------------------------------------------------------

    startRealtime: () => {
      get().stopRealtime()
      const token = {}
      liveToken = token
      stopChannel = subscribeToBoard(requireSupabase(), get().boardId, receive, (status) => {
        if (liveToken !== token) return
        set({ realtimeStatus: status })
        // Changes made while (re)connecting weren't delivered: catch up once subscribed.
        if (status === 'connected') void silentRefresh()
      })
    },

    stopRealtime: () => {
      liveToken = null
      stopChannel?.()
      stopChannel = null
    },

    resyncRealtime: () => {
      if (!liveToken) return
      if (get().realtimeStatus === 'connected') void silentRefresh()
      else get().startRealtime()
    },

    setDragging: (value) => {
      if (dragging === value) return
      dragging = value
      if (!value) scheduleFlush()
    },
  }
})

// Selectors ---------------------------------------------------------------
// Zustand v5 needs selectors that return a stable value. Select the raw arrays
// (`useTaskStore((s) => s.tasks)`) and derive with these inside useMemo, or wrap
// array-returning selectors with `useShallow` from 'zustand/react/shallow'.

export const sortSections = (sections: Section[]) => [...sections].sort(byPosition)

export const tasksInSection = (tasks: Task[], sectionId: string) =>
  tasks.filter((t) => t.section_id === sectionId).sort(byPosition)

/** Tasks for one section as shown on screen: filtered by showCompleted, ordered by sortBy. */
export function visibleTasksInSection(
  tasks: Task[],
  sectionId: string,
  {
    showCompleted,
    sortBy,
    project = null,
  }: { showCompleted: boolean; sortBy: SortBy; project?: string | null },
): Task[] {
  const list = tasksInSection(tasks, sectionId).filter(
    (t) => (showCompleted || !t.is_completed) && (!project || t.projects.includes(project)),
  )
  if (sortBy === 'title') return list.sort((a, b) => a.title.localeCompare(b.title))
  if (sortBy === 'dueDate') {
    // Tasks without a due date go last; ties keep manual order (sort is stable).
    return list.sort((a, b) => {
      if (a.due_date === b.due_date) return 0
      if (!a.due_date) return 1
      if (!b.due_date) return -1
      return a.due_date < b.due_date ? -1 : 1
    })
  }
  return list
}

/** The project shown in the main area, or null for My Tasks. */
export const activeProjectOf = (view: ActiveView): string | null =>
  view === 'my_tasks' ? null : view.project

/** Every project on the board: saved projects plus names used on tasks, sorted by name. */
export function allProjectNames(tasks: Task[], projectRows: ProjectRow[]): string[] {
  const names = new Set(projectRows.map((r) => r.name))
  for (const t of tasks) for (const p of t.projects) names.add(p)
  return [...names].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }))
}

export const selectUnreadCount = (s: TaskStore) => s.tasks.filter((t) => t.is_unread).length
