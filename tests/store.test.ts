import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getBoardIdFromUrl } from '../src/lib/board'
import { BOARD, moveTo, rule, section, task } from './helpers/builders'
import { installFakeSupabase, type FakeSupabase, type LoggedRequest } from './helpers/fakeSupabase'
import { openStore, settle, useFakeClock } from './helpers/loadStore'

let server: FakeSupabase

beforeEach(() => {
  useFakeClock()
  localStorage.clear()
  server = installFakeSupabase()
})
afterEach(async () => {
  await settle() // finish queued saves before the fake server goes away
  vi.useRealTimers()
})

const sections = [
  section('intake', 0, { is_locked: true }),
  section('today', 1),
  section('later', 2),
]

async function openBoard(...tasks: ReturnType<typeof task>[]) {
  server.put('sections', ...sections)
  server.put('tasks', ...tasks)
  const store = await openStore(`?board=${BOARD}`)
  await store.state().init()
  await settle()
  return store
}

const taskIn = (store: Awaited<ReturnType<typeof openStore>>, id: string) =>
  store.state().tasks.find((t) => t.id === id)!
const idsIn = (store: Awaited<ReturnType<typeof openStore>>, sectionId: string) =>
  store.tasksInSection(store.state().tasks, sectionId).map((t) => t.id)

describe('board name from the link', () => {
  it.each([
    ['?board=board-a', 'board-a'],
    ['?x=1&board=board_b2', 'board_b2'],
    ['?board=%20My%20Team!%20', 'my-team'],
    ['', 'default-team'],
    ['?board=', 'default-team'],
    ['?board=!!!', 'default-team'],
    [`?board=${'a'.repeat(80)}`, 'a'.repeat(64)],
  ])('%s opens %s', (search, expected) => {
    expect(getBoardIdFromUrl(search)).toBe(expected)
  })
})

describe('board scoping', () => {
  it('loads only the board in the link and names it on every request', async () => {
    server.put('sections', section('other-section', 0, { board_id: 'board-b', is_locked: true }))
    server.put('tasks', task('other-task', 'other-section', { board_id: 'board-b' }))
    const store = await openBoard(task('mine', 'later'))

    expect(store.state().status).toBe('ready')
    expect(store.state().tasks.map((t) => t.id)).toEqual(['mine'])
    expect(store.state().sections.map((s) => s.id)).toEqual(['intake', 'today', 'later'])

    const id = store.state().addTask('later', 'New')
    store.state().updateTask(id, { title: 'Renamed' })
    store.state().addSection('Extra')
    store.state().createProject('Launch')
    store.state().addRule({ name: 'r', condition: { type: 'overdue' }, action: moveTo('today') })
    store.state().deleteTask(id)
    await settle()

    expect(store.state().syncError).toBeNull()
    expect(server.writes()).toHaveLength(6)
    expect(new Set(server.requests.map((r) => r.board))).toEqual(new Set([BOARD]))
    for (const read of server.requests.filter((r) => r.method === 'GET')) {
      expect(read.query.board_id).toBe(`eq.${BOARD}`)
    }
    expect(server.row('tasks', 'other-task')).toBeDefined()
  })

  it('fills an empty board with starter rows of that board only', async () => {
    const store = await openStore('?board=brand-new')
    await store.state().init()
    await settle()

    expect(store.state().sections.map((s) => s.name)).toEqual([
      'Recently assigned',
      'Do today',
      'Do next week',
      'Do later',
    ])
    const rows = Object.values(server.db).flat()
    expect(rows.length).toBeGreaterThan(0)
    expect(rows.every((r) => r.board_id === 'brand-new')).toBe(true)
  })

  it('does not duplicate starter rows when two people open a new board together', async () => {
    const [one, two] = [await openStore('?board=brand-new'), await openStore('?board=brand-new')]
    await Promise.all([one.state().init(), two.state().init()])
    await settle()
    expect(server.db.sections).toHaveLength(4)
    expect(server.db.tasks).toHaveLength(5)
    expect(server.db.rules).toHaveLength(2)
  })

  it('does not add starter rows to a board that has sections but no tasks', async () => {
    const store = await openBoard()
    expect(store.state().tasks).toEqual([])
    expect(server.writes()).toEqual([])
  })

  it('shows an error, and adds nothing, when the board cannot be read', async () => {
    server.failNext((r) => r.table === 'sections', 'database is down')
    const store = await openStore(`?board=${BOARD}`)
    await store.state().init()
    expect(store.state()).toMatchObject({ status: 'error', error: 'database is down' })
    expect(server.writes()).toEqual([])
  })

  it('puts back a missing intake section', async () => {
    server.put('sections', section('today', 0))
    const store = await openStore(`?board=${BOARD}`)
    await store.state().init()
    await settle()
    expect(store.sortSections(store.state().sections)[0]).toMatchObject({
      name: 'Recently assigned',
      is_locked: true,
    })
    expect(server.db.sections.filter((s) => s.is_locked)).toHaveLength(1)
  })
})

describe('tasks', () => {
  it('shows a new private task at once, then saves it', async () => {
    const store = await openBoard(task('a', 'later', { position: 4 }))
    const id = store.state().addTask('later', '  Buy milk  ')
    expect(taskIn(store, id)).toMatchObject({ title: 'Buy milk', projects: [], position: 5 })
    expect(server.row('tasks', id)).toBeUndefined()
    await settle()
    expect(server.row('tasks', id)).toMatchObject({ title: 'Buy milk', board_id: BOARD })
  })

  it('sets and clears the completion time, and clears the unread dot', async () => {
    const store = await openBoard(task('a', 'later', { is_unread: true }))
    store.state().toggleTaskComplete('a')
    expect(taskIn(store, 'a')).toMatchObject({ is_completed: true, is_unread: false })
    expect(taskIn(store, 'a').completed_at).toBe(new Date().toISOString())
    store.state().toggleTaskComplete('a')
    expect(taskIn(store, 'a')).toMatchObject({ is_completed: false, completed_at: null })
    await settle()
    expect(server.row('tasks', 'a')).toMatchObject({ is_completed: false, completed_at: null })
  })

  it('moves a task between sections and renumbers both', async () => {
    const store = await openBoard(
      task('a', 'today', { position: 0 }),
      task('b', 'today', { position: 1 }),
      task('c', 'later', { position: 0 }),
      task('d', 'later', { position: 1 }),
    )
    store.state().moveTask('a', 'later', 1)
    expect(idsIn(store, 'today')).toEqual(['b'])
    expect(idsIn(store, 'later')).toEqual(['c', 'a', 'd'])
    await settle()
    expect(['b', 'c', 'a', 'd'].map((id) => server.row('tasks', id)!.position)).toEqual([0, 0, 1, 2])
    // The untouched task is not rewritten, so it can't overwrite someone else's edit.
    expect((server.writes()[0].body as { id: string }[]).map((t) => t.id).sort()).toEqual(['a', 'b', 'd'])
  })

  it('returns to the saved state and reports it when a save is refused', async () => {
    const store = await openBoard(task('a', 'later', { title: 'Saved' }))
    vi.spyOn(console, 'error').mockImplementation(() => {})
    server.failNext((r) => r.method === 'PATCH')
    store.state().updateTask('a', { title: 'Not saved' })
    await settle()
    expect(taskIn(store, 'a').title).toBe('Saved')
    expect(store.state().syncError).toEqual({ action: 'sync.updateTask', message: 'refused by test' })
  })
})

describe('sections', () => {
  it('never renames, deletes or moves the locked intake section', async () => {
    const store = await openBoard()
    store.state().renameSection('intake', 'Inbox')
    store.state().deleteSection('intake')
    store.state().reorderSections(['later', 'intake', 'today'])
    await settle()
    expect(store.sortSections(store.state().sections).map((s) => s.name)).toEqual([
      'intake',
      'later',
      'today',
    ])
    expect(server.row('sections', 'intake')).toMatchObject({ name: 'intake', position: 0 })
  })

  it('keeps the tasks of a deleted section', async () => {
    const store = await openBoard(
      task('kept', 'today', { position: 0 }),
      task('a', 'later', { position: 0 }),
      task('b', 'later', { position: 1 }),
    )
    store.state().deleteSection('later')
    expect(idsIn(store, 'today')).toEqual(['kept', 'a', 'b'])
    await settle()
    expect(server.row('sections', 'later')).toBeUndefined()
    expect(server.db.tasks.map((t) => [t.id, t.section_id])).toEqual([
      ['kept', 'today'],
      ['a', 'today'],
      ['b', 'today'],
    ])
  })

  it.each([
    ['moving its tasks', (r: LoggedRequest) => r.method === 'POST' && r.table === 'tasks'],
    ['checking for other tasks', (r: LoggedRequest) => r.method === 'PATCH' && r.table === 'tasks'],
    ['deleting it', (r: LoggedRequest) => r.method === 'DELETE' && r.table === 'sections'],
  ])('keeps the section and its tasks when %s fails', async (_step, request) => {
    const store = await openBoard(task('a', 'later'))
    vi.spyOn(console, 'error').mockImplementation(() => {})
    server.failNext(request)
    store.state().deleteSection('later')
    await settle()
    expect(server.row('sections', 'later')).toBeDefined()
    expect(server.row('tasks', 'a')).toBeDefined()
    expect(store.state().sections.map((s) => s.id)).toContain('later')
    expect(store.state().tasks.map((t) => t.id)).toEqual(['a'])
    expect(store.state().syncError?.action).toBe('sync.deleteSection')
  })

  it('keeps a task someone else just added to the deleted section', async () => {
    const store = await openBoard()
    server.put('tasks', task('theirs', 'later'))
    store.state().deleteSection('later')
    await settle()
    expect(server.row('sections', 'later')).toBeUndefined()
    expect(server.row('tasks', 'theirs')).toMatchObject({ section_id: 'today' })
  })

  it('keeps a task whose earlier move out of the section failed', async () => {
    const store = await openBoard(task('a', 'later'))
    vi.spyOn(console, 'error').mockImplementation(() => {})
    server.failNext((r) => r.method === 'POST' && r.table === 'tasks')
    store.state().moveTask('a', 'today', 0)
    store.state().deleteSection('later')
    await settle()
    expect(server.row('tasks', 'a')).toMatchObject({ section_id: 'today' })
  })
})

describe('rules in the store', () => {
  const dueToday = rule('due-today', { type: 'due_today' }, moveTo('today'))

  it('run on load, append to the target section, and are saved', async () => {
    server.put('rules', dueToday)
    const store = await openBoard(
      task('there', 'today', { position: 3 }),
      task('a', 'later', { due_date: '2026-03-11', position: 0 }),
      task('b', 'later', { due_date: '2026-03-11', position: 1 }),
    )
    expect(idsIn(store, 'today')).toEqual(['there', 'a', 'b'])
    expect(server.row('tasks', 'b')).toMatchObject({ section_id: 'today', position: 5 })
  })

  it('run on the edited task only', async () => {
    const store = await openBoard(task('a', 'later'), task('b', 'later', { due_date: '2026-03-11' }))
    store.useTaskStore.setState({ rules: [dueToday] })
    store.state().updateTask('a', { due_date: '2026-03-11' })
    expect(taskIn(store, 'a').section_id).toBe('today')
    expect(taskIn(store, 'b').section_id).toBe('later')
  })

  it('move an assigned task only once it has been opened', async () => {
    server.put('rules', dueToday)
    const store = await openBoard(
      task('new', 'intake', { due_date: '2026-03-11', is_unread: true, assigned_by: 'Priya' }),
    )
    expect(taskIn(store, 'new').section_id).toBe('intake')
    expect(store.selectUnreadCount(store.state())).toBe(1)
    store.state().openTask('new')
    expect(taskIn(store, 'new')).toMatchObject({ section_id: 'today', is_unread: false })
  })
})

describe('projects and visible tasks', () => {
  it('reuses a project whose name differs only by case', async () => {
    const store = await openBoard(task('a', 'later', { projects: ['Launch'] }))
    expect(store.state().createProject('  launch ')).toBe('Launch')
    expect(store.state().createProject('   ')).toBeNull()
    expect(store.state().projectRows).toEqual([])
  })

  it('renames a project on its tasks, its rules and in the open view', async () => {
    server.put('projects', { id: 'p', board_id: BOARD, name: 'Launch', created_at: '2026-03-01T08:00:00.000Z' })
    server.put('rules', rule('r', { type: 'has_project', project: 'Launch' }, moveTo('later')))
    const store = await openBoard(
      task('a', 'later', { projects: ['Ops', 'Launch'] }),
      task('b', 'later', { projects: ['Ops'] }),
    )
    store.state().setActiveView({ project: 'Launch' })
    expect(store.state().renameProject('Launch', '  Big  launch ')).toBe(true)
    expect(store.state().activeView).toEqual({ project: 'Big launch' })
    await settle()
    expect(store.state().syncError).toBeNull()
    expect(server.row('projects', 'p')!.name).toBe('Big launch')
    expect(server.row('tasks', 'a')!.projects).toEqual(['Ops', 'Big launch'])
    expect(server.row('tasks', 'b')!.projects).toEqual(['Ops'])
    expect(server.row('rules', 'r')!.condition).toEqual({ type: 'has_project', project: 'Big launch' })
  })

  it('refuses a name another project has, but allows changing only the case', async () => {
    const store = await openBoard(task('a', 'later', { projects: ['Launch', 'Ops'] }))
    expect(store.state().renameProject('Launch', 'ops')).toBe(false)
    expect(store.state().renameProject('Launch', '  ')).toBe(true)
    await settle()
    expect(server.writes()).toEqual([])
    expect(store.state().renameProject('Launch', 'LAUNCH')).toBe(true)
    await settle()
    expect(server.row('tasks', 'a')!.projects).toEqual(['LAUNCH', 'Ops'])
  })

  it('deletes a project without deleting its tasks', async () => {
    const store = await openBoard(task('a', 'later', { projects: ['Launch', 'Ops'] }))
    store.state().setActiveView({ project: 'Launch' })
    store.state().deleteProject('Launch')
    await settle()
    expect(store.state().activeView).toBe('my_tasks')
    expect(server.row('tasks', 'a')!.projects).toEqual(['Ops'])
  })

  it('filters by section, project and completion, and sorts', async () => {
    const { visibleTasksInSection } = await openStore('')
    const tasks = [
      task('c', 'later', { position: 0, projects: ['Ops'] }),
      task('a', 'later', { position: 1, due_date: '2026-03-20' }),
      task('b', 'later', { position: 2, due_date: '2026-03-12', projects: ['Ops'] }),
      task('done', 'later', { position: 3, is_completed: true, projects: ['Ops'] }),
      task('elsewhere', 'today', { projects: ['Ops'] }),
    ]
    const ids = (options: Partial<Parameters<typeof visibleTasksInSection>[2]>) =>
      visibleTasksInSection(tasks, 'later', { showCompleted: false, sortBy: 'manual', ...options }).map(
        (t) => t.id,
      )
    expect(ids({})).toEqual(['c', 'a', 'b'])
    expect(ids({ showCompleted: true })).toEqual(['c', 'a', 'b', 'done'])
    expect(ids({ project: 'Ops' })).toEqual(['c', 'b'])
    expect(ids({ sortBy: 'title' })).toEqual(['a', 'b', 'c'])
    expect(ids({ sortBy: 'dueDate' })).toEqual(['b', 'a', 'c'])
  })
})
