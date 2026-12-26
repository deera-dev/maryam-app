import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'
import { readLocalSupabase } from '../tests/local-supabase.ts'

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url))
const local = readLocalSupabase()

export default defineConfig({
  root: here('.'),
  resolve: { alias: { '@': here('./src') } },
  test: {
    include: ['tests/**/*.test.ts'],
    globalSetup: [here('../tests/api/global-setup.ts')],
    testTimeout: 20_000,
    env: {
      VITE_SUPABASE_URL: local.API_URL,
      VITE_SUPABASE_PUBLISHABLE_KEY: local.PUBLISHABLE_KEY,
    },
  },
})
