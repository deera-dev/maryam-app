import { expect, test } from '@playwright/test'
import { expectToFit } from './accounts-helpers'
import { addBrand, signInAsAdmin } from './brand-helpers'

test('a problem goes from a report to done', async ({ page }, testInfo) => {
  await signInAsAdmin(page, addBrand())
  await page.getByRole('link', { name: 'Akun', exact: true }).click()
  await page.getByRole('button', { name: 'Laporkan masalah' }).click()
  await page
    .getByLabel('Apa yang terjadi?')
    .fill('Tombol Simpan di halaman penjualan ditekan tapi tidak terjadi apa-apa')
  await page.getByRole('button', { name: 'Kirim' }).click()
  await expect(page.getByText('Laporan terkirim')).toBeVisible()

  await page.goto('/')
  await page.getByRole('link', { name: /laporan masalah baru/ }).click()
  await page.getByRole('link', { name: 'Catat laporan' }).click()
  await page.getByLabel('Isi laporan').fill('Struk dari toko tidak keluar')
  await page.getByRole('button', { name: /^Pelapor/ }).click()
  await page.getByRole('dialog').getByRole('listitem').first().click()
  await expect(page.getByRole('button', { name: 'Hapus pelapor' })).toBeVisible()
  await expectToFit(page, testInfo, 'problem-report-new')
  await page.getByRole('button', { name: 'Simpan' }).click()

  const list = page.getByRole('table', { name: 'Laporan masalah' })
  await expect(list.locator('tbody tr')).toHaveCount(2)
  await expectToFit(page, testInfo, 'problem-reports')
  await list.getByRole('link', { name: /Tombol Simpan/ }).click()
  await expectToFit(page, testInfo, 'problem-report')
  await page.getByRole('button', { name: 'Mulai kerjakan' }).click()
  await page.getByRole('button', { name: 'Tandai selesai' }).click()
  await expect(page.getByRole('button', { name: 'Buka lagi' })).toBeVisible()
  await page.getByRole('tab', { name: 'Riwayat' }).click()
  await expect(page.getByText(/Dikerjakan/).first()).toBeVisible()
  await expectToFit(page, testInfo, 'problem-report-history')
})
