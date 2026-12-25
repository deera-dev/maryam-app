import { expect, test } from '@playwright/test'
import { expectToFit } from './accounts-helpers'
import { addBrand, addCut, allow, signInAsAdmin } from './brand-helpers'

test('an admin gives a product its photo and prices, then changes a price', async ({
  page,
}, testInfo) => {
  test.setTimeout(60_000)
  const subdomain = addBrand()
  await signInAsAdmin(page, subdomain)
  allow(subdomain, 'edit_price')
  await page.goto('/products')
  await expect(page.getByText(/^Belum ada produk/)).toBeVisible()
  await expectToFit(page, testInfo, 'products-empty')

  addCut(subdomain)
  await page.reload()
  const products = page.getByRole('list', { name: 'Produk' })
  await expect(products).toContainText('Belum masuk stok')
  await expectToFit(page, testInfo, 'products-without-photo')
  await products.getByRole('link').click()
  await expect(page.getByRole('heading', { name: 'W-001-WLF' })).toBeVisible()
  await expect(page.getByText('Belum diisi')).toHaveCount(2)
  await expectToFit(page, testInfo, 'product-without-photo')

  await page.getByLabel('Tambah foto').setInputFiles('public/icon-512.png')
  await page.getByRole('button', { name: 'Lihat foto W-001-WLF' }).click()
  const photo = page.getByRole('dialog', { name: 'W-001-WLF' })
  await expect(photo.getByRole('button', { name: 'Ganti foto' })).toBeVisible()
  await expect(photo.getByRole('img', { name: 'W-001-WLF' })).toBeVisible()
  await expectToFit(page, testInfo, 'product-photo')
  await page.keyboard.press('Escape')

  const setPrice = async (price: string) => {
    await page.getByRole('link', { name: 'Ubah harga' }).click()
    await page.getByLabel('Midi').fill(price)
    await page.getByLabel('Jumbo').fill('195000')
    await expectToFit(page, testInfo, 'product-prices')
    await page.getByRole('button', { name: 'Simpan' }).click()
  }
  await setPrice('175000')
  await expect(page.getByText('Rp 175.000')).toBeVisible()
  await setPrice('185000')
  await expect(page.getByText('Rp 185.000')).toBeVisible()
  await expectToFit(page, testInfo, 'product')
  await page.getByRole('tab', { name: 'Riwayat' }).click()
  await expect(page.getByText(/Midi · Harga jual: Rp 175\.000/)).toBeVisible()
  await expectToFit(page, testInfo, 'product-price-history')

  await page.goto('/products')
  await expect(products).toContainText('mulai Rp 185.000')
  await expect(products.getByRole('img', { name: 'W-001-WLF' })).toBeVisible()
  await expectToFit(page, testInfo, 'products')
})

test('an admin prices the codes without a price in one table', async ({
  page,
}, testInfo) => {
  const subdomain = addBrand()
  await signInAsAdmin(page, subdomain)
  allow(subdomain, 'edit_price')
  addCut(subdomain)
  await page.goto('/products')
  await page.getByRole('link', { name: 'Isi harga jual' }).click()
  await page.getByRole('button', { name: 'Tambah 1 kode tanpa harga' }).click()
  await expect(page.getByLabel('Kode model, baris 1')).toHaveValue('W-001-WLF')
  await page.getByLabel('Midi, baris 1').fill('185000')
  await page.getByLabel('Jumbo, baris 1').fill('195000')
  await page.getByLabel('Kode model, baris 2').fill('W-999-WLF')
  await page.getByLabel('Kode model, baris 2').blur()
  await page.getByLabel('Midi, baris 2').fill('1')
  await expect(page.getByText('Belum ada di daftar. Cek ejaannya.')).toBeVisible()
  await expectToFit(page, testInfo, 'price-list')
  await page.getByRole('button', { name: 'Hapus baris 2' }).click()
  await expect(page.getByText('2 harga diisi')).toBeVisible()
  await page.getByRole('button', { name: 'Simpan' }).click()

  const products = page.getByRole('list', { name: 'Produk' })
  await expect(products).toContainText('mulai Rp 185.000')
  await expectToFit(page, testInfo, 'products-price-list')
})
