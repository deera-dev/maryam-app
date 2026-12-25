import { expect, type Page, test } from '@playwright/test'
import { expectHeading, expectToFit } from './accounts-helpers'
import { addBrand, signInAsAdmin } from './brand-helpers'

function rows(page: Page, list: string) {
  return page.getByRole('list', { name: list }).getByRole('listitem')
}

async function openPart(page: Page, name: string) {
  await page.goto('/settings')
  await page.getByRole('main').getByRole('link', { name, exact: true }).last().click()
  await expectHeading(page, name)
}

test('an admin adds, archives and restores a location', async ({ page }, testInfo) => {
  await signInAsAdmin(page, addBrand())
  await page.goto('/settings')
  await expect(page.getByRole('heading', { name: 'Pengaturan', level: 1 })).toBeVisible()
  await expectToFit(page, testInfo, 'settings')
  await openPart(page, 'Lokasi')
  await expect(page.getByText('Belum ada lokasi.')).toBeVisible()

  await page.getByRole('link', { name: 'Tambah lokasi' }).click()
  await page
    .getByLabel('Nama lokasi', { exact: true })
    .fill('Gudang bahan contoh yang namanya panjang')
  await page.getByLabel('Jenis').selectOption('Gudang bahan')
  await page.getByLabel('Alamat').fill('Jalan Contoh nomor 1, lantai 2')
  await expectToFit(page, testInfo, 'location-new')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(rows(page, 'Lokasi')).toHaveCount(1)
  await expectToFit(page, testInfo, 'location-list')

  await rows(page, 'Lokasi').getByRole('link').click()
  await page.getByRole('button', { name: 'Arsipkan' }).click()
  await expect(page.getByRole('button', { name: 'Pulihkan' })).toBeVisible()
  await expectToFit(page, testInfo, 'location-archived')
  await page.getByRole('button', { name: 'Pulihkan' }).click()
  await expect(page.getByRole('button', { name: 'Arsipkan' })).toBeVisible()
  await page.getByRole('tab', { name: 'Riwayat' }).click()
  await expect(page.getByText('Lokasi ditambah')).toBeVisible()
  await expectToFit(page, testInfo, 'location-history')
})

test('an admin adds sizes and puts them in order', async ({ page }, testInfo) => {
  await signInAsAdmin(page, addBrand())
  await openPart(page, 'Ukuran')
  for (const size of ['S', 'M']) {
    await page.getByRole('link', { name: 'Tambah ukuran' }).click()
    await page.getByLabel('Nama ukuran', { exact: true }).fill(size)
    await page.getByRole('button', { name: 'Simpan' }).click()
    await expect(rows(page, 'Ukuran').filter({ hasText: size })).toBeVisible()
  }
  await page.getByRole('link', { name: 'Atur urutan' }).click()
  await page.getByRole('button', { name: 'Naikkan M' }).click()
  await expect(rows(page, 'Atur urutan')).toHaveText(['M', 'S'])
  await expectToFit(page, testInfo, 'size-order')
  await expect(page.getByRole('button', { name: 'Turunkan M' })).toBeEnabled()
  await page.reload()
  await expect(rows(page, 'Atur urutan')).toHaveText(['M', 'S'])
})
