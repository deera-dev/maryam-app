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
  await page.getByRole('button', { name: /^Tambah 1 kode/ }).click()
  await expect(page.getByLabel('Kode model, baris 1')).toHaveValue('W-001-WLF')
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
  await page.getByLabel('Biaya, Bordir').fill('100000')
  await page.getByLabel('Untuk berapa baju, Bordir').fill('50')
  await expect(page.getByText('Rp 100.000 ÷ 50 = Rp 2.000 per baju')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Rincian HPP' })).toContainText(
    'Rp 24.200',
  )
  await expectToFit(page, testInfo, 'cost-parts')
  await page.getByRole('button', { name: 'Simpan' }).click()

  await expect(page.getByText('Rp 24.200').first()).toBeVisible()
  await page.getByRole('button', { name: 'Salin ke kode lain' }).click()
  await expect(
    page.getByText(/^Yang disalin: Upah potong, Upah jahit, Bordir/),
  ).toBeVisible()
  await expectToFit(page, testInfo, 'cost-copy')
})
