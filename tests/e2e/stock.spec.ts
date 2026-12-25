import { expect, type Page, test } from '@playwright/test'
import { expectToFit } from './accounts-helpers'
import { addBrand, addCut, signInAsAdmin } from './brand-helpers'

async function pickModel(page: Page, code: string) {
  await page.getByRole('button', { name: 'Kode model' }).click()
  const picker = page.getByRole('dialog', { name: 'Pilih kode model' })
  await picker.getByRole('button', { name: new RegExp(code) }).click()
}

test('an admin records opening stock, reads it per set, then takes it back', async ({
  page,
}, testInfo) => {
  test.setTimeout(60_000)
  const subdomain = addBrand()
  addCut(subdomain)
  await signInAsAdmin(page, subdomain)
  await page.goto('/products')
  await expect(page.getByText('Belum masuk stok')).toBeVisible()
  await page
    .getByRole('navigation', { name: 'Isi menu Produk' })
    .getByRole('link', { name: 'Stok awal' })
    .click()
  await page.getByRole('link', { name: 'Catat stok awal' }).last().click()

  await page.getByLabel('Lokasi').selectOption('Gudang jadi')
  await pickModel(page, 'W-001-WLF')
  const black = page.getByRole('group', { name: '1 · Hitam' })
  await black.getByLabel('Midi').fill('5')
  await page.getByRole('group', { name: '2 · Putih' }).getByLabel('Midi').fill('3')
  await expect(page.getByText('8 pcs')).toBeVisible()
  await expectToFit(page, testInfo, 'opening-stock-new')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByRole('heading', { name: 'W-001-WLF' })).toBeVisible()
  await expectToFit(page, testInfo, 'opening-stock')
  await page.getByRole('tab', { name: 'Riwayat' }).click()
  await expect(page.getByText('Stok awal dicatat')).toBeVisible()

  await page.goto('/products')
  const products = page.getByRole('list', { name: 'Produk' }).getByRole('listitem')
  await expect(products).toContainText(['8 pcs'])
  await products.getByRole('link').click()
  await expect(page.getByText('Kurang', { exact: true })).toBeVisible()
  await expect(page.getByText('8 pcs · 3 seri lengkap')).toBeVisible()
  await expectToFit(page, testInfo, 'product-stock')
  await page.getByRole('link', { name: /Stok awal, Gudang jadi/ }).click()

  await page.getByRole('button', { name: 'Batalkan stok awal' }).click()
  const sheet = page.getByRole('dialog', { name: 'Batalkan stok awal' })
  await sheet.getByLabel('Alasan').fill('Salah lokasi')
  await sheet.getByRole('button', { name: 'Batalkan stok awal' }).click()
  await expect(page.getByText(/Alasan: Salah lokasi/)).toBeVisible()
  await page.goto('/stock/movements')
  await expect(page.getByText(/Stok awal dibatalkan/)).toBeVisible()
  await expectToFit(page, testInfo, 'stock-movements')
})

test('an old code gets its colors while it is counted', async ({ page }, testInfo) => {
  const subdomain = addBrand()
  addCut(subdomain)
  await signInAsAdmin(page, subdomain)
  await page.goto('/stock/past-models/new')
  await page.getByLabel('Tukang potong').selectOption('Wawan')
  await page.getByLabel('Nomor').fill('124')
  await page.getByLabel('Bahan utama').selectOption('Wolfis')
  await page.getByLabel('Tanggal potong').fill('2026-09-01')
  await expectToFit(page, testInfo, 'past-model')
  await page.getByRole('button', { name: 'Simpan' }).click()

  await expect(page.getByRole('button', { name: 'Kode model' })).toContainText(
    'W-124-WLF',
  )
  await page.getByLabel('Lokasi').selectOption('Toko 1')
  await page.getByLabel('Warna', { exact: true }).selectOption('Hitam')
  await page.getByRole('group', { name: 'Hitam' }).getByLabel('Jumbo').fill('2')
  await expectToFit(page, testInfo, 'opening-stock-old-code')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByRole('heading', { name: 'W-124-WLF' })).toBeVisible()
  await expect(page.getByText('Jumbo 2')).toBeVisible()
})
