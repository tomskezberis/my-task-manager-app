import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'happy-dom',
    setupFiles: ['tests/setup.ts'],
    restoreMocks: true,
    // Starting Postgres for the database tests can be slow on a cold machine.
    testTimeout: 30_000,
    hookTimeout: 30_000,
    // Each test opens the app afresh, which supabase-js mistakes for duplicate clients on one page.
    onConsoleLog: (log) => !log.includes('Multiple GoTrueClient instances'),
    // These win over a developer's own .env, so tests can never use the real project.
    env: {
      VITE_SUPABASE_URL: 'http://supabase.test',
      VITE_SUPABASE_ANON_KEY: 'test-anon-key',
    },
  },
})
