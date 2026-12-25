import { defineConfig, devices } from '@playwright/test'
import { readLocalSupabase } from './tests/local-supabase'

const baseURL = 'http://127.0.0.1:4173'
const local = readLocalSupabase()
process.env.LOCAL_MAILPIT_URL = local.MAILPIT_URL
const phone = devices['Pixel 7']

export default defineConfig({
  testDir: './tests/e2e',
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL, locale: 'id-ID', timezoneId: 'Asia/Jakarta' },
  projects: [
    { name: 'phone-360', use: { ...phone, viewport: { width: 360, height: 740 } } },
    { name: 'phone-390', use: { ...phone, viewport: { width: 390, height: 844 } } },
    {
      name: 'laptop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 768 } },
    },
  ],
  webServer: {
    command: 'pnpm build && pnpm preview --host 127.0.0.1 --port 4173 --strictPort',
    url: baseURL,
    env: {
      VITE_SUPABASE_URL: local.API_URL,
      VITE_SUPABASE_PUBLISHABLE_KEY: local.PUBLISHABLE_KEY,
    },
  },
})
