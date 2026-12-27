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
  await page.getByRole('link', { name: 'Atur biaya model' }).click()
  await expect(page.getByRole('textbox', { name: /^HPP per pcs/ })).toHaveValue(
    'Rp 65.000',
  )
  await expectToFit(page, testInfo, 'model-costs')
  await page.getByRole('textbox', { name: /^HPP per pcs/ }).fill('')
  await page.getByText('Tidak pakai finishing').click()
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByText('Tidak pakai', { exact: true })).toBeVisible()
  await expectToFit(page, testInfo, 'cost-without-finishing')
})
