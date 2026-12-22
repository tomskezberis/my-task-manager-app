import type { SupabaseClient } from '@supabase/supabase-js'

type StatusCallback = (status: string, err?: Error) => void

/** Records Realtime channels and lets a test play the server's side of them. */
export function fakeChannels() {
  const channels: {
    topic: string
    event: string
    removed: boolean
    signal: () => void
    status: StatusCallback
  }[] = []
  let finishRemoving: (() => void) | null = null
  let slowRemoval = false

  const channel = (topic: string) => {
    const entry = {
      topic,
      event: '',
      removed: false,
      signal: () => {},
      status: (() => {}) as StatusCallback,
    }
    channels.push(entry)
    const api = {
      entry,
      on(type: string, filter: { event: string }, callback: () => void) {
        if (type !== 'broadcast') throw new Error(`Unexpected subscription type ${type}`)
        entry.event = filter.event
        entry.signal = callback
        return api
      },
      subscribe(callback: StatusCallback) {
        entry.status = callback
        return api
      },
    }
    return api
  }
  const removeChannel = (api: ReturnType<typeof channel>) => {
    api.entry.removed = true
    if (!slowRemoval) return Promise.resolve('ok')
    return new Promise((resolve) => (finishRemoving = () => resolve('ok')))
  }

  return {
    channels,
    client: { channel, removeChannel } as unknown as SupabaseClient,
    removeSlowly: () => (slowRemoval = true),
    finishRemoving: () => finishRemoving?.(),
  }
}
