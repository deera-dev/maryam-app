import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['tests/production/**/*.test.ts'],
    globalSetup: ['./tests/api/global-setup.ts'],
    testTimeout: 20_000,
  },
})
