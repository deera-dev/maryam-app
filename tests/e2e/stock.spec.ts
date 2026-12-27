import { expect, test } from '@playwright/test'
import { expectToFit } from './accounts-helpers'
import { addBrand, addCut, signInAsAdmin } from './brand-helpers'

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
  await page.getByLabel('Kode model, baris 1').fill('w001')
  const codes = page.getByRole('listbox', { name: 'Kode model' }).getByRole('option')
  await codes.click()
  await expect(page.getByLabel('Midi, baris 1')).toBeFocused()
  await page.getByLabel('Midi, baris 1').fill('5')
  await expect(page.getByLabel('Warna, baris 2')).toHaveValue('2 · Putih')
  await page.getByLabel('Midi, baris 2').fill('3')
  await expect(page.getByText('8 pcs')).toBeVisible()
  await expectToFit(page, testInfo, 'opening-stock-new')
  await page.getByRole('button', { name: 'Simpan' }).click()
  const openings = page.getByRole('table', { name: 'Stok awal' })
  await openings.getByRole('link', { name: /W-001-WLF/ }).click()
  await expect(page.getByRole('heading', { name: 'W-001-WLF' })).toBeVisible()
  await expectToFit(page, testInfo, 'opening-stock')
  await page.getByRole('tab', { name: 'Riwayat' }).click()
  await expect(page.getByText('Stok awal dicatat')).toBeVisible()

  await page.goto('/products')
  const products = page.getByRole('list', { name: 'Produk' }).getByRole('listitem')
  await expect(products).toContainText(['8 pcs'])
  await products.getByRole('link').click()
  await page.getByRole('tab', { name: 'Stok' }).click()
  await expect(page.getByText('Kurang', { exact: true })).toBeVisible()
  await expect(page.getByText('8 pcs · 3 seri lengkap')).toBeVisible()
  await expectToFit(page, testInfo, 'product-stock')
  await page.getByRole('link', { name: 'Atur batas minimum' }).click()
  await page.getByRole('textbox', { name: 'Midi' }).fill('10')
  await expectToFit(page, testInfo, 'product-minimums')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await page.getByRole('tab', { name: 'Stok' }).click()
  await expect(page.getByText('Menipis')).toBeVisible()
  await expectToFit(page, testInfo, 'product-stock-low')
  await page.goto('/')
  await page.getByRole('link', { name: /kode stoknya menipis/ }).click()
  await expect(products).toContainText(['Menipis · 8 pcs'])
  await expectToFit(page, testInfo, 'products-low')
  await products.getByRole('link').click()
  await page.getByRole('tab', { name: 'Stok' }).click()
  await page.getByRole('link', { name: /Stok awal, Gudang jadi/ }).click()

  await page.getByRole('button', { name: 'Batalkan stok awal' }).click()
  const sheet = page.getByRole('dialog', { name: 'Batalkan stok awal' })
  await sheet.getByLabel('Alasan').fill('Salah lokasi')
  await sheet.getByRole('button', { name: 'Batalkan stok awal' }).click()
  await expect(page.getByText(/Alasan: Salah lokasi/)).toBeVisible()
  await page.goto('/stock/movements')
  await expect(page.getByRole('row', { name: /Stok awal dibatalkan/ })).toBeVisible()
  await expectToFit(page, testInfo, 'stock-movements')
})

test('an admin pastes what a store has, old codes included', async ({
  page,
}, testInfo) => {
  const subdomain = addBrand()
  addCut(subdomain)
  await signInAsAdmin(page, subdomain)
  await page.goto('/stock/openings/new')
  await page.getByLabel('Lokasi').selectOption('Toko 1')
  await page.getByRole('button', { name: 'Tempel dari Excel' }).click()
  const sheet = page.getByRole('dialog', { name: 'Tempel dari Excel' })
  await sheet
    .getByLabel('Baris dari Excel')
    .fill(
      [
        'Kode\tWarna\tMidi\tJumbo',
        'W-001-WLF\tHitam\t4\t1',
        'W-124-WLF\tHitam\t\t2',
        '\tMerah bata\t3\t',
      ].join('\n'),
    )
  await sheet.getByRole('button', { name: 'Masukkan 3 baris' }).click()
  await expect(page.getByLabel('Warna, baris 1')).toHaveValue('1 · Hitam')
  await expectToFit(page, testInfo, 'opening-stock-pasted')
  await page.getByRole('button', { name: 'Daftarkan semuanya' }).click()
  await page.getByLabel('Tanggal potong W-124-WLF').fill('2026-09-01')
  await expect(page.getByText('10 pcs')).toBeVisible()
  await expectToFit(page, testInfo, 'opening-stock-old-code')
  await page.getByRole('button', { name: 'Simpan' }).click()

  const openings = page.getByRole('table', { name: 'Stok awal' })
  await expect(openings.locator('tbody tr')).toHaveCount(2)
  await openings.getByRole('link', { name: /W-124-WLF/ }).click()
  await expect(page.getByText('Jumbo 2')).toBeVisible()
})

test('a code of another shape is added by hand', async ({ page }, testInfo) => {
  const subdomain = addBrand()
  addCut(subdomain)
  await signInAsAdmin(page, subdomain)
  await page.goto('/stock/openings/new')
  await page.getByRole('link', { name: 'Daftarkan kode yang bentuknya lain' }).click()
  await page.getByLabel('Tukang potong').selectOption('Wawan')
  await page.getByLabel('Nomor').fill('124')
  await page.getByLabel('Bahan utama').selectOption('Wolfis')
  await page.getByLabel('Tanggal potong').fill('2026-09-01')
  await expectToFit(page, testInfo, 'past-model')
  await page.getByRole('button', { name: 'Simpan' }).click()

  await page.getByLabel('Kode model, baris 1').fill('w-124-wlf')
  await page.getByLabel('Kode model, baris 1').press('Enter')
  await expect(page.getByLabel('Warna, baris 1')).toBeFocused()

  await page.goto('/products')
  await page.getByRole('link', { name: /W-124-WLF/ }).click()
  await page.getByRole('tab', { name: 'Potongan' }).click()
  await page.getByRole('link', { name: 'Betulkan kode lama' }).click()
  await expect(page.getByLabel('Nomor')).toHaveValue('124')
  await page.getByLabel('Nomor').fill('142')
  await expectToFit(page, testInfo, 'past-model-correct')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByRole('heading', { name: 'W-142-WLF' })).toBeVisible()
  await expectToFit(page, testInfo, 'past-model-cut')
})
