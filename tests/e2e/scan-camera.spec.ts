import { expect, test } from '@playwright/test'
import { addBrand, signInAsAdmin } from './brand-helpers'

test.use({
  permissions: ['camera'],
  launchOptions: {
    args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
  },
})

test('the scan page may use the camera', async ({ page }) => {
  await signInAsAdmin(page, addBrand())
  await page.goto('/sewing/scan')
  await expect(page.getByText('Arahkan ke QR di kartu jahit.')).toBeVisible()
})
