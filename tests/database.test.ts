// @vitest-environment node
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import schema from '../supabase/schema.sql?raw'
import addRepeat from '../supabase/repeating-tasks/01-add-repeat.sql?raw'
import addSignal from '../supabase/board-access/01-add-board-signal.sql?raw'
import lockDown from '../supabase/board-access/02-lock-down.sql?raw'
import undoSignal from '../supabase/board-access/undo-01-board-signal.sql?raw'
import undoLockDown from '../supabase/board-access/undo-02-lock-down.sql?raw'
import { subscribeToBoard } from '../src/lib/realtime'
import { BOARD_HEADER } from '../src/lib/board'
import { fakeChannels } from './helpers/fakeChannels'

// Runs the real SQL scripts in PGlite: Postgres itself, inside the test process.
// Hosted Supabase supplies a few things that plain Postgres lacks, so they are stood in for here:
// the anon role, the live sync publication, and realtime.send (which records what it was sent).
const SUPABASE_STAND_IN = `
  create role anon nologin;
  create role authenticated nologin;
  grant usage on schema public to anon;
  create publication supabase_realtime;
  create schema realtime;
  create table realtime.sent (payload jsonb, event text, topic text, private boolean);
  create function realtime.send(payload jsonb, event text, topic text, private boolean default true)
  returns void language sql as 'insert into realtime.sent values (payload, event, topic, private)';
`
const TABLES = ['sections', 'tasks', 'rules', 'projects'] as const

let pg: PGlite

/** Runs one statement the way the API does: as anon, with the request's headers. */
async function as(board: string | null, sql: string) {
  return pg.transaction(async (tx) => {
    const headers = board === null ? {} : { [BOARD_HEADER]: board }
    await tx.query(`select set_config('request.headers', $1, true)`, [JSON.stringify(headers)])
    await tx.exec('set local role anon')
    return tx.query<Record<string, unknown>>(sql)
  })
}

const insertInto = {
  sections: (b: string, id: string) =>
    `insert into sections (id, board_id, name) values ('${id}', '${b}', 'S')`,
  tasks: (b: string, id: string) =>
    `insert into tasks (id, board_id, section_id, title) values ('${id}', '${b}', '${b}-sections', 'T')`,
  rules: (b: string, id: string) =>
    `insert into rules (id, board_id, name, condition, action) values ('${id}', '${b}', 'R', '{}', '{}')`,
  projects: (b: string, id: string) =>
    `insert into projects (id, board_id, name) values ('${id}', '${b}', '${id}')`,
}

const ids = async (sql: string) => (await pg.query<{ id: string }>(sql)).rows.map((r) => r.id)
const sent = async () =>
  (await pg.query<{ topic: string; event: string; payload: object; private: boolean }>(
    'select * from realtime.sent order by topic',
  )).rows
const policies = async () =>
  (await pg.query<{ policyname: string }>(
    `select distinct policyname from pg_policies where schemaname = 'public'`,
  )).rows.map((r) => r.policyname)
const streamed = async () =>
  (await pg.query(`select * from pg_publication_tables where pubname = 'supabase_realtime'`)).rows.length

async function newDatabase() {
  pg = await PGlite.create()
  await pg.exec(SUPABASE_STAND_IN)
  await pg.exec(schema)
}

describe('after both board-access scripts', () => {
  beforeAll(async () => {
    await newDatabase()
    await pg.exec(addSignal)
    await pg.exec(lockDown)
    return () => pg.close()
  })
  beforeEach(async () => {
    await pg.exec('truncate sections, tasks, rules, projects cascade')
    for (const board of ['board-a', 'board-b']) {
      for (const table of TABLES) await pg.exec(insertInto[table](board, `${board}-${table}`))
    }
    await pg.exec('truncate realtime.sent')
  })

  describe.each(TABLES)('%s', (table) => {
    it('shows only the rows of the board named in the request', async () => {
      const { rows } = await as('board-a', `select id from ${table}`)
      expect(rows).toEqual([{ id: `board-a-${table}` }])
    })

    it('shows nothing without a board, or for an unknown one', async () => {
      expect((await as(null, `select id from ${table}`)).rows).toEqual([])
      expect((await as('', `select id from ${table}`)).rows).toEqual([])
      expect((await as('board', `select id from ${table}`)).rows).toEqual([])
    })

    it('cannot change or delete another board, even by id', async () => {
      const target = `where id = 'board-b-${table}'`
      const update = await as('board-a', `update ${table} set board_id = 'board-a' ${target}`)
      const remove = await as('board-a', `delete from ${table} ${target}`)
      expect([update.affectedRows, remove.affectedRows]).toEqual([0, 0])
      expect(await ids(`select id from ${table} where board_id = 'board-b'`)).toEqual([`board-b-${table}`])
    })

    it('cannot add a row to, or move a row to, another board', async () => {
      const refused = /row-level security/
      await expect(as('board-a', insertInto[table]('board-b', 'x'))).rejects.toThrow(refused)
      await expect(as(null, insertInto[table]('board-b', 'x'))).rejects.toThrow(refused)
      await expect(as('board-a', `update ${table} set board_id = 'board-b'`)).rejects.toThrow(refused)
    })

    it('allows adding, changing and deleting on its own board, and signals each', async () => {
      await as('board-a', insertInto[table]('board-a', 'new'))
      await as('board-a', `update ${table} set created_at = now() where id = 'new'`)
      await as('board-a', `delete from ${table} where id = 'new'`)
      const signal = { topic: 'board-changes:board-a', event: 'changed', payload: {}, private: false }
      expect(await sent()).toEqual([signal, signal, signal])
    })
  })

  it('sends signals on the topic and event the app listens for', async () => {
    const { client, channels } = fakeChannels()
    subscribeToBoard(client, 'board-a', () => {}, () => {})
    await new Promise((resolve) => setImmediate(resolve))
    await as('board-a', insertInto.tasks('board-a', 'new'))
    const [signal] = await sent()
    expect({ topic: signal.topic, event: signal.event }).toEqual({
      topic: channels[0].topic,
      event: channels[0].event,
    })
  })

  it('sends one signal per board for a change to many rows', async () => {
    await as('board-a', `insert into projects (board_id, name) values ('board-a', '1'), ('board-a', '2')`)
    expect(await sent()).toHaveLength(1)
    await pg.exec(`truncate realtime.sent; update projects set created_at = now()`)
    expect((await sent()).map((s) => s.topic)).toEqual(['board-changes:board-a', 'board-changes:board-b'])
  })

  it('still saves the change when the signal cannot be sent', async () => {
    await pg.exec('alter table realtime.sent rename to unavailable')
    try {
      await as('board-a', insertInto.tasks('board-a', 'new'))
    } finally {
      await pg.exec('alter table realtime.unavailable rename to sent')
    }
    expect(await ids(`select id from tasks where id = 'new'`)).toEqual(['new'])
  })

  it('deletes the tasks still in a deleted section', async () => {
    await as('board-a', `delete from sections where id = 'board-a-sections'`)
    expect(await ids('select id from tasks')).toEqual(['board-b-tasks'])
  })
})

describe('running and undoing the scripts', () => {
  beforeEach(async () => {
    await newDatabase()
    return () => pg.close()
  })
  const failed = () => pg.exec('rollback')

  it('refuses the lock before the signal is installed, changing nothing', async () => {
    await expect(pg.exec(lockDown)).rejects.toThrow(/Run 01-add-board-signal.sql first/)
    await failed()
    expect(await policies()).toEqual([])
  })

  it('refuses the lock while another open policy exists, changing nothing', async () => {
    await pg.exec(addSignal)
    await pg.exec(`create policy "forgotten" on tasks for select to anon using (true)`)
    await expect(pg.exec(lockDown)).rejects.toThrow(/Other policies exist \(tasks: "forgotten"\)/)
    await failed()
    expect(await policies()).toEqual(['forgotten'])
  })

  it('can be run twice, undone in order, and keeps every row', async () => {
    await pg.exec(insertInto.sections('board-a', 'board-a-sections'))
    for (const script of [addSignal, addSignal, lockDown, lockDown]) await pg.exec(script)
    expect(await policies()).toEqual(['anon board link access'])
    expect(await streamed()).toBe(0)

    await expect(pg.exec(undoSignal)).rejects.toThrow(/depend/)
    await failed()
    expect((await as('board-a', 'select id from sections')).rows).toHaveLength(1)

    await pg.exec(undoLockDown)
    expect(await policies()).toEqual(['anon full access'])
    expect(await streamed()).toBe(4)
    await pg.exec(undoSignal)
    expect((await as(null, 'select id from sections')).rows).toEqual([{ id: 'board-a-sections' }])
  })

  it('adds the repeat column to a database in use, keeping its tasks and access rules', async () => {
    for (const script of [addSignal, lockDown]) await pg.exec(script)
    await pg.exec('alter table tasks drop column repeat') // As it was before repeating tasks.
    await pg.exec(insertInto.sections('board-a', 'board-a-sections') + ';' + insertInto.tasks('board-a', 'old'))
    for (const script of [addRepeat, addRepeat]) await pg.exec(script)
    await as('board-a', `update tasks set repeat = '{"type":"daily"}' where id = 'old'`)
    expect((await as('board-a', 'select id, repeat from tasks')).rows).toEqual([
      { id: 'old', repeat: { type: 'daily' } },
    ])
    expect((await as('board-b', 'select id from tasks')).rows).toEqual([])
  })
})
