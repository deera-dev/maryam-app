import { defineConfig, devices } from '@playwright/test'
import app from './playwright.config'

const { CHROMIUM_PATH } = process.env
const [server] = [app.webServer ?? []].flat()

export default defineConfig({
  use: app.use ?? {},
  webServer: server ? [{ ...server, reuseExistingServer: true }] : [],
  reporter: 'list',
  testDir: './tests/guide-pictures',
  globalSetup: './tests/guide-pictures/tell-story.ts',
  fullyParallel: true,
  projects: [
    {
      name: 'guide',
      use: {
        ...devices['Pixel 7'],
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 2,
        colorScheme: 'light',
        ...(CHROMIUM_PATH ? { launchOptions: { executablePath: CHROMIUM_PATH } } : {}),
      },
    },
  ],
})
