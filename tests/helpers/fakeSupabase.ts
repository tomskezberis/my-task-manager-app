import { vi } from 'vitest'

export type Row = Record<string, unknown> & { id: string; board_id: string }
type Table = 'sections' | 'tasks' | 'rules' | 'projects'

export interface LoggedRequest {
  method: string
  table: Table
  /** The board named in the x-board-id header. */
  board: string | null
  query: Record<string, string>
  body: unknown
}

/**
 * An in-memory stand-in for the Supabase REST API, behind the real supabase-js client.
 * It covers only the calls the store makes. Like the row policies, it reaches only the rows of
 * the board named in the header; the policies themselves are tested in database.test.ts.
 */
export function installFakeSupabase() {
  const db: Record<Table, Row[]> = { sections: [], tasks: [], rules: [], projects: [] }
  const requests: LoggedRequest[] = []
  const failures: { match: (r: LoggedRequest) => boolean; message: string }[] = []
  let gate: Promise<void> | null = null

  const json = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = new URL(String(input))
    if (url.origin !== 'http://supabase.test') throw new Error(`Unexpected host ${url.origin}`)
    const table = url.pathname.replace('/rest/v1/', '') as Table
    const headers = new Headers(init.headers)
    const request: LoggedRequest = {
      method: init.method ?? 'GET',
      table,
      board: headers.get('x-board-id'),
      query: Object.fromEntries(url.searchParams),
      body: init.body ? JSON.parse(String(init.body)) : undefined,
    }
    requests.push(request)

    const failure = failures.findIndex((f) => f.match(request))
    if (failure >= 0) {
      const [{ message }] = failures.splice(failure, 1)
      return json(400, { message, code: 'TEST', details: null, hint: null })
    }

    const allowed = (row: Row) => row.board_id === request.board
    const filters = Object.entries(request.query).filter(([, v]) => v.startsWith('eq.'))
    const selected = (row: Row) =>
      allowed(row) && filters.every(([key, v]) => String(row[key]) === v.slice(3))

    if (request.method === 'GET') {
      const [column] = (request.query.order ?? 'id').split('.')
      const rows = db[table].filter(selected)
      rows.sort((a, b) => ((a[column] as string) < (b[column] as string) ? -1 : 1))
      const response = json(200, rows)
      // A held read answers with the rows as they were when it was made, like a slow network.
      if (gate) await gate
      return response
    }

    if (gate) await gate

    if (request.method === 'POST') {
      const rows = (Array.isArray(request.body) ? request.body : [request.body]) as Row[]
      if (!rows.every(allowed)) return json(403, { message: 'violates row-level security policy' })
      const prefer = headers.get('prefer') ?? ''
      const conflictKeys = (request.query.on_conflict ?? 'id').split(',')
      for (const row of rows) {
        const index = db[table].findIndex((r) => conflictKeys.every((k) => r[k] === row[k]))
        if (index < 0) db[table].push(row)
        else if (prefer.includes('merge-duplicates')) db[table][index] = { ...db[table][index], ...row }
        else if (!prefer.includes('ignore-duplicates')) return json(409, { message: 'duplicate key' })
      }
      return new Response(null, { status: 201 })
    }

    if (request.method === 'PATCH') {
      db[table] = db[table].map((r) => (selected(r) ? { ...r, ...(request.body as Row) } : r))
    } else if (request.method === 'DELETE') {
      const gone = new Set(db[table].filter(selected).map((r) => r.id))
      db[table] = db[table].filter((r) => !gone.has(r.id))
      // As in schema.sql: deleting a section deletes the tasks still in it.
      if (table === 'sections') db.tasks = db.tasks.filter((t) => !gone.has(t.section_id as string))
    } else {
      throw new Error(`Unexpected method ${request.method}`)
    }
    return new Response(null, { status: 204 })
  })

  return {
    db,
    requests,
    put(table: Table, ...rows: object[]) {
      db[table].push(...(structuredClone(rows) as Row[]))
    },
    row: (table: Table, id: string) => db[table].find((r) => r.id === id),
    writes: () => requests.filter((r) => r.method !== 'GET'),
    /** How many times the whole board was read. */
    boardReads: () => requests.filter((r) => r.method === 'GET' && r.table === 'tasks').length,
    failNext(match: (r: LoggedRequest) => boolean, message = 'refused by test') {
      failures.push({ match, message })
    },
    /** Holds every response until the returned function is called. */
    hold() {
      let release = () => {}
      gate = new Promise<void>((resolve) => {
        release = () => {
          gate = null
          resolve()
        }
      })
      return release
    },
  }
}

export type FakeSupabase = ReturnType<typeof installFakeSupabase>
