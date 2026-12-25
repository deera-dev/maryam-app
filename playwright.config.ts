import { defineConfig, devices } from '@playwright/test'

const alamat = 'http://127.0.0.1:4173'
const hp = devices['Pixel 7']

export default defineConfig({
  testDir: './tests/e2e',
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: alamat, locale: 'id-ID', timezoneId: 'Asia/Jakarta' },
  projects: [
    { name: 'hp-360', use: { ...hp, viewport: { width: 360, height: 740 } } },
    { name: 'hp-390', use: { ...hp, viewport: { width: 390, height: 844 } } },
    {
      name: 'laptop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 768 } },
    },
  ],
  webServer: {
    command: 'pnpm build && pnpm preview --host 127.0.0.1 --port 4173 --strictPort',
    url: alamat,
    env: {
      VITE_SUPABASE_URL: 'http://127.0.0.1:54321',
      VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_contoh',
    },
  },
})
