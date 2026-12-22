import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { subscribeToBoard as Subscribe } from '../src/lib/realtime'
import { BOARD, section, task } from './helpers/builders'
import { fakeChannels } from './helpers/fakeChannels'
import { installFakeSupabase, type FakeSupabase } from './helpers/fakeSupabase'
import { openStore, settle, useFakeClock } from './helpers/loadStore'

describe('subscribeToBoard', () => {
  let subscribeToBoard: typeof Subscribe
  beforeEach(async () => {
    vi.resetModules()
    ;({ subscribeToBoard } = await import('../src/lib/realtime'))
  })

  it('listens on a topic that belongs to one board', async () => {
    const { client, channels } = fakeChannels()
    const onChanged = vi.fn()
    subscribeToBoard(client, 'board-a', onChanged, () => {})
    subscribeToBoard(client, 'board-b', () => {}, () => {})
    await settle()
    expect(channels.map((c) => c.topic)).toEqual(['board-changes:board-a', 'board-changes:board-b'])
    channels[1].signal()
    expect(onChanged).not.toHaveBeenCalled()
    channels[0].signal()
    expect(onChanged).toHaveBeenCalledTimes(1)
  })

  it('reports connection changes', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { client, channels } = fakeChannels()
    const seen: string[] = []
    subscribeToBoard(client, 'board-a', () => {}, (s) => seen.push(s))
    await settle()
    channels[0].status('SUBSCRIBED')
    channels[0].status('CHANNEL_ERROR', new Error('lost'))
    channels[0].status('SUBSCRIBED')
    channels[0].status('TIMED_OUT')
    expect(seen).toEqual(['connecting', 'connected', 'disconnected', 'connected', 'disconnected'])
  })

  it('opens the next channel only after the previous one has closed', async () => {
    const fake = fakeChannels()
    fake.removeSlowly()
    const stop = subscribeToBoard(fake.client, 'board-a', () => {}, () => {})
    await settle()
    stop()
    subscribeToBoard(fake.client, 'board-a', () => {}, () => {})
    await settle()
    expect(fake.channels).toHaveLength(1)
    fake.finishRemoving()
    await settle()
    expect(fake.channels.map((c) => c.removed)).toEqual([true, false])
  })

  it('never opens a channel that was stopped straight away', async () => {
    const { client, channels } = fakeChannels()
    subscribeToBoard(client, 'board-a', () => {}, () => {})()
    await settle()
    expect(channels).toEqual([])
  })
})

describe('live updates in the store', () => {
  let server: FakeSupabase
  beforeEach(() => {
    useFakeClock()
    localStorage.clear()
    server = installFakeSupabase()
    server.put('sections', section('intake', 0, { is_locked: true }), section('later', 1))
    server.put('tasks', task('a', 'later'), task('b', 'later', { position: 1 }))
  })
  afterEach(async () => {
    await settle()
    vi.useRealTimers()
  })

  /** Moves the clock, then lets whatever that started finish. */
  const wait = async (ms: number) => {
    await vi.advanceTimersByTimeAsync(ms)
    await settle()
  }

  async function openLive() {
    const store = await openStore(`?board=${BOARD}`)
    const fake = fakeChannels()
    vi.spyOn(store.supabase, 'channel').mockImplementation(fake.client.channel.bind(fake.client))
    vi.spyOn(store.supabase, 'removeChannel').mockImplementation(
      fake.client.removeChannel.bind(fake.client),
    )
    await store.state().init()
    store.state().startRealtime()
    await settle()
    fake.channels[0].status('SUBSCRIBED')
    await settle()
    const readsAtStart = server.boardReads()
    return {
      ...store,
      channels: fake.channels,
      signal: () => fake.channels.at(-1)!.signal(),
      /** Board reads since the subscription was up. */
      reads: () => server.boardReads() - readsAtStart,
      title: (id: string) => store.state().tasks.find((t) => t.id === id)?.title,
    }
  }
  const remoteEdit = (id: string, title: string) => {
    server.row('tasks', id)!.title = title
  }

  it('re-reads the board on a signal and keeps unchanged rows as they are', async () => {
    const store = await openLive()
    const before = store.state()
    remoteEdit('a', 'From another tab')
    store.signal()
    await wait(0)
    expect(store.title('a')).toBe('From another tab')
    expect(store.state().tasks[1]).toBe(before.tasks[1])
    expect(store.state().sections).toBe(before.sections)
    expect(server.requests.every((r) => r.board === BOARD)).toBe(true)
  })

  it('catches up on changes missed before the connection was up', async () => {
    const store = await openLive()
    remoteEdit('a', 'Missed')
    store.channels[0].status('SUBSCRIBED')
    await settle()
    expect(store.title('a')).toBe('Missed')
  })

  it('does not write anything back after a remote change', async () => {
    const store = await openLive()
    remoteEdit('a', 'Remote')
    store.signal()
    await wait(0)
    expect(server.writes()).toEqual([])
  })

  it('turns the signals from its own burst of saves into one re-read', async () => {
    const store = await openLive()
    for (const title of ['1', '2', '3']) {
      store.state().updateTask('a', { title })
      store.signal()
    }
    await settle()
    await wait(500)
    store.signal() // the last echo arrives late
    await wait(500)
    expect(store.reads()).toBe(0)
    await wait(1000)
    expect(store.reads()).toBe(1)
    expect(store.title('a')).toBe('3')
  })

  it('waits for a drag to end', async () => {
    const store = await openLive()
    store.state().setDragging(true)
    remoteEdit('a', 'Remote')
    store.signal()
    await wait(10_000)
    expect(store.title('a')).toBe('a')
    store.state().setDragging(false)
    await wait(0)
    expect(store.title('a')).toBe('Remote')
  })

  it('never overwrites an edit made while the board was being re-read', async () => {
    const store = await openLive()
    const release = server.hold()
    store.signal()
    await wait(0)
    expect(store.reads()).toBe(1)
    store.state().updateTask('a', { title: 'Typed meanwhile' })
    const seen = new Set<string | undefined>()
    const unsubscribe = store.useTaskStore.subscribe(() => seen.add(store.title('a')))
    release()
    await settle()
    await wait(1500)
    unsubscribe()
    expect([...seen].filter((t) => t !== 'Typed meanwhile')).toEqual([])
    expect(store.title('a')).toBe('Typed meanwhile')
    expect(server.row('tasks', 'a')!.title).toBe('Typed meanwhile')
  })

  it('tries again after a failed re-read', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const store = await openLive()
    remoteEdit('a', 'Remote')
    server.failNext((r) => r.method === 'GET' && r.table === 'tasks')
    store.signal()
    await wait(0)
    expect(store.title('a')).toBe('a')
    await wait(5000)
    expect(store.title('a')).toBe('Remote')
  })

  it('closes the task drawer only when its task was deleted elsewhere', async () => {
    const store = await openLive()
    store.state().openTask('a')
    remoteEdit('b', 'Remote')
    store.signal()
    await wait(0)
    expect(store.state().openTaskId).toBe('a')
    server.db.tasks = server.db.tasks.filter((t) => t.id !== 'a')
    store.signal()
    await wait(0)
    expect(store.state().openTaskId).toBeNull()
  })

  it('ignores a subscription it has replaced, and reconnects on wake-up', async () => {
    const store = await openLive()
    store.channels[0].status('TIMED_OUT')
    expect(store.state().realtimeStatus).toBe('disconnected')
    store.state().resyncRealtime()
    await settle()
    expect(store.channels).toHaveLength(2)
    store.channels[1].status('SUBSCRIBED')
    store.channels[0].status('CLOSED')
    expect(store.state().realtimeStatus).toBe('connected')
  })
})
