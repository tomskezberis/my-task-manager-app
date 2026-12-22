import { vi } from 'vitest'

/** Lets promise chains (queued writes, fetches) finish without moving the fake clock. */
export async function settle() {
  for (let i = 0; i < 60; i++) await new Promise((resolve) => setImmediate(resolve))
}

/** 11 March 2026, 10:00 on the local clock. */
export const NOW = new Date(2026, 2, 11, 10, 0, 0)

export function useFakeClock() {
  vi.useFakeTimers({ now: NOW, toFake: ['Date', 'setTimeout', 'clearTimeout'] })
}

/** Opens the app's store as a freshly loaded page at `search` would. Nothing is shared between calls. */
export async function openStore(search: string) {
  window.history.replaceState(null, '', `/${search}`)
  vi.resetModules()
  const store = await import('../../src/store/useTaskStore')
  const { supabase } = await import('../../src/lib/supabase')
  return { ...store, supabase: supabase!, state: () => store.useTaskStore.getState() }
}
