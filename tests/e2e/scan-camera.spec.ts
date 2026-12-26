import { expect, test } from '@playwright/test'
import { addCards } from '../sample-cards'
import { addBrand, signInAsAdmin } from './brand-helpers'

test.use({
  permissions: ['camera'],
  launchOptions: {
    args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
  },
})

test('the camera keeps running from card to card and after saving', async ({ page }) => {
  const subdomain = addBrand()
  addCards(subdomain, 2)
  await signInAsAdmin(page, subdomain)
  await page.goto('/sewing/scan')
  const aim = page.getByText('Arahkan ke QR di kartu jahit.')
  await expect(aim).toBeVisible()
  const camera = page.getByLabel('Kamera')
  const opened = await camera.evaluate((video: HTMLVideoElement) => {
    return (video.srcObject as MediaStream).id
  })

  await page.getByRole('button', { name: 'Penjahit yang setor' }).click()
  await page.getByRole('button', { name: '29 · Dodi Contoh' }).click()
  await page.getByLabel('Nomor kartu', { exact: true }).fill('0001')
  await page.getByRole('button', { name: 'Masukkan' }).click()
  await expect(page.getByText(/^Masuk daftar: W-001-WLF/)).toBeVisible()
  await expect(aim).toBeVisible()
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByText(/^1 kartu · 12 pcs/)).toBeVisible()
  await expect(page.getByText(/Belum ada kartu di daftar/)).toBeVisible()
  await expect(aim).toBeVisible()
  const isSame = await camera.evaluate(
    (video: HTMLVideoElement, id) => (video.srcObject as MediaStream).id === id,
    opened,
  )
  expect(isSame).toBe(true)
})
