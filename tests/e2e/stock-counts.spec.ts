import { expect, test } from '@playwright/test'
import { expectToFit } from './accounts-helpers'
import { addBrand, addCut, signInAsAdmin } from './brand-helpers'

test('an admin counts a store and stock follows the count', async ({
  page,
}, testInfo) => {
  test.setTimeout(60_000)
  const subdomain = addBrand()
  addCut(subdomain)
  await signInAsAdmin(page, subdomain)
  await page.goto('/stock/counts')
  await expect(page.getByText('Belum ada opname.')).toBeVisible()
  await page.getByRole('link', { name: 'Mulai opname' }).click()
  await page.getByLabel('Lokasi').selectOption('Toko 1')
  await expectToFit(page, testInfo, 'stock-count-new')
  await page.getByRole('button', { name: 'Simpan' }).click()

  await expect(page.getByRole('heading', { name: 'Toko 1' })).toBeVisible()
  await page.getByRole('link', { name: 'Hitung kode model' }).click()
  await page.getByRole('button', { name: 'Kode model' }).click()
  const picker = page.getByRole('dialog', { name: 'Pilih kode model' })
  await picker.getByRole('button', { name: /W-001-WLF/ }).click()
  await page.getByRole('group', { name: '1 · Hitam' }).getByLabel('Midi').fill('4')
  await page.getByRole('button', { name: 'Isi 0 untuk yang kosong' }).click()
  await expect(page.getByText('4 pcs')).toBeVisible()
  await expectToFit(page, testInfo, 'stock-count-model')
  await page.getByRole('button', { name: 'Simpan' }).click()

  await expect(page.getByText('Selisih 4 pcs').first()).toBeVisible()
  await expectToFit(page, testInfo, 'stock-count-open')
  await page.goto('/')
  await expect(page.getByText('opname belum diselesaikan')).toBeVisible()
  await page.getByText('opname belum diselesaikan').click()
  await page.getByRole('link', { name: /Toko 1/ }).click()
  await page.getByRole('link', { name: 'Selesaikan opname' }).click()
  await page.getByLabel('Alasan').selectOption('Salah catat')
  await expectToFit(page, testInfo, 'stock-count-finish')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByText(/^Diselesaikan/)).toBeVisible()
  await expectToFit(page, testInfo, 'stock-count')

  await page.goto('/stock/counts')
  await expect(page.getByRole('table', { name: 'Stok opname' })).toContainText('Toko 1')
  await expectToFit(page, testInfo, 'stock-counts')
  await page.goto('/stock/movements')
  await page
    .getByRole('row', { name: /Stok opname.*Toko 1/ })
    .getByRole('link')
    .click()
  await expect(page.getByRole('heading', { name: 'Toko 1' })).toBeVisible()
})
