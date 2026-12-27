import { expect, test } from '@playwright/test'
import { expectToFit } from './accounts-helpers'
import { addBrand, addCut, signInAsOwnerOf } from './brand-helpers'

test('the owner types a cost that is already known', async ({ page }, testInfo) => {
  test.setTimeout(60_000)
  const subdomain = addBrand()
  addCut(subdomain)
  await signInAsOwnerOf(page, subdomain)

  await page.goto('/products/costs')
  await page.getByRole('link', { name: 'Isi HPP banyak kode' }).click()
  await page.getByRole('button', { name: /kode yang belum lengkap$/ }).click()
  await expect(page.getByLabel('Kode model, baris 1').first()).toHaveValue('W-001-WLF')
  const cloth = page.getByRole('table', { name: 'Kain dan puring' })
  await cloth.getByLabel('Kode model, baris 1').fill('W-001-WLF')
  await cloth.getByLabel('Nama kain, baris 1').fill('Asahi')
  await cloth.getByLabel('Dipakai, baris 1').fill('350')
  await cloth.getByLabel('Satuan, baris 1').fill('cm')
  await cloth.getByLabel('Untuk berapa baju, baris 1').fill('4')
  await cloth.getByLabel('Harga per yard, baris 1').fill('15000')
  await expect(cloth.getByText('Rp 14.354 per baju')).toBeVisible()
  await page.getByLabel('HPP per pcs, baris 1').fill('65000')
  await expect(page.getByText('1 kode diisi')).toBeVisible()
  await expectToFit(page, testInfo, 'cost-sheet')
  await page.getByRole('button', { name: 'Simpan' }).click()

  await page.getByRole('link', { name: /W-001-WLF/ }).click()
  await expect(page.getByText('HPP yang diisi langsung')).toBeVisible()
  await expect(page.getByText('Rp 65.000').first()).toBeVisible()
  await expectToFit(page, testInfo, 'known-cost')
  await page.getByRole('link', { name: 'Isi HPP' }).click()
  await expect(page.getByRole('textbox', { name: /^HPP per baju/ })).toHaveValue(
    'Rp 65.000',
  )
  await expectToFit(page, testInfo, 'model-costs')
  await page.getByRole('textbox', { name: /^HPP per baju/ }).fill('')
  await page.getByText('Tidak pakai finishing').click()
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByText('Tidak pakai', { exact: true })).toBeVisible()
  await expectToFit(page, testInfo, 'cost-without-finishing')
})

test('the owner types the parts of a cost and sees the total at once', async ({
  page,
}, testInfo) => {
  test.setTimeout(90_000)
  const subdomain = addBrand()
  addCut(subdomain)
  await signInAsOwnerOf(page, subdomain)

  await page.goto('/products/costs')
  await page.getByRole('link', { name: 'Harga dasar' }).click()
  await page.getByLabel('Harga satuan, baris 1').fill('700')
  await expect(page.getByText(/kode ikut dihitung ulang/)).toBeVisible()
  await expectToFit(page, testInfo, 'standard-costs')
  await page.getByRole('button', { name: 'Simpan' }).click()

  await page.getByRole('link', { name: /W-001-WLF/ }).click()
  await expect(page.getByText('Rp 700', { exact: true }).first()).toBeVisible()
  await page.getByRole('link', { name: 'Isi HPP' }).click()
  await page.getByLabel('Upah per baju, Upah potong').fill('1500')
  await page.getByLabel('Upah per baju, Upah jahit').fill('20000')
  await page.getByRole('button', { name: 'Tambah kain atau puring' }).click()
  await page.getByLabel(/^Nama, Kain dan puring/).fill('Puring')
  await page.getByLabel('Dipakai, Puring').fill('350')
  await page.getByLabel('Diukur dalam, Puring').selectOption('Cm')
  await page.getByLabel('Untuk berapa baju, Puring').fill('4')
  await page.getByLabel('Harga per yard, Puring').fill('15000')
  await expect(page.getByText('350 cm ÷ 91,44 = 3,8276 yard')).toBeVisible()
  await expect(
    page.getByText('3,8276 yard × Rp 15.000 ÷ 4 = Rp 14.354 per baju'),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Tambah alat atau aksesoris' }).click()
  await page.getByLabel(/^Nama, Alat dan aksesoris/).fill('Bordir')
  await page.getByLabel('Jumlah, Bordir').fill('1')
  await page.getByLabel('Harga satuan, Bordir').fill('100000')
  await page.getByLabel('Untuk berapa baju, Bordir').fill('50')
  await expect(page.getByText('1 × Rp 100.000 ÷ 50 = Rp 2.000 per baju')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Rincian HPP' })).toContainText(
    'Rp 38.554',
  )
  await expectToFit(page, testInfo, 'cost-parts')
  await page.getByRole('button', { name: 'Simpan' }).click()

  await expect(page.getByText('Rp 38.554').first()).toBeVisible()
  await page.getByRole('button', { name: 'Salin ke kode lain' }).click()
  await expect(page.getByText(/^Yang disalin: .*Bordir/)).toBeVisible()
  await expectToFit(page, testInfo, 'cost-copy')
})
