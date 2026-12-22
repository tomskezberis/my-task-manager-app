import { beforeEach, vi } from 'vitest'

// No test may reach a network. Tests that need a server install the fake one from helpers/.
beforeEach(() => {
  vi.stubGlobal('fetch', (input: unknown) => {
    throw new Error(`Unexpected network request in a test: ${String(input)}`)
  })
  vi.stubGlobal(
    'WebSocket',
    class {
      constructor(url: string) {
        throw new Error(`Unexpected WebSocket in a test: ${url}`)
      }
    },
  )
  // The store reads this when it is created. Answer the same way on every machine.
  if (typeof window !== 'undefined') {
    window.matchMedia = ((query: string) => ({
      matches: false,
      media: query,
      addEventListener() {},
      removeEventListener() {},
    })) as unknown as typeof window.matchMedia
  }
})
