import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['tests/api/**/*.test.ts'],
    globalSetup: ['./tests/api/local-supabase.ts'],
    testTimeout: 20_000,
  },
})
