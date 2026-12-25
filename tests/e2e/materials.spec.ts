import { expect, test } from '@playwright/test'
import { expectToFit } from './accounts-helpers'
import { addBrand, signInAsAdmin } from './brand-helpers'

test('an admin adds a supplier and a cash account', async ({ page }, testInfo) => {
  await signInAsAdmin(page, addBrand())
  await page.goto('/suppliers')
  await expect(page.getByText('Belum ada supplier.')).toBeVisible()
  await page.getByRole('link', { name: 'Tambah supplier' }).click()
  await page
    .getByLabel('Nama supplier', { exact: true })
    .fill('Toko kain contoh yang namanya panjang sekali')
  await page.getByLabel('Nomor HP').fill('0812 0000 0001')
  await expectToFit(page, testInfo, 'supplier-new')
  await page.getByRole('button', { name: 'Simpan' }).click()
  const suppliers = page.getByRole('list', { name: 'Supplier' }).getByRole('listitem')
  await expect(suppliers).toHaveCount(1)
  await expectToFit(page, testInfo, 'supplier-list')
  await suppliers.getByRole('link').click()
  await page.getByRole('tab', { name: 'Riwayat' }).click()
  await expect(page.getByText('Supplier ditambah')).toBeVisible()
  await expectToFit(page, testInfo, 'supplier-history')

  await page.goto('/settings/cash-accounts')
  await page.getByRole('link', { name: 'Tambah akun kas' }).click()
  await page.getByLabel('Nama akun', { exact: true }).fill('Rekening contoh')
  await page.getByLabel('Jenis').selectOption('Rekening bank')
  await expectToFit(page, testInfo, 'cash-account-new')
  await page.getByRole('button', { name: 'Simpan' }).click()
  const accounts = page.getByRole('list', { name: 'Akun kas' }).getByRole('listitem')
  await expect(accounts).toHaveCount(1)
  await expectToFit(page, testInfo, 'cash-account-list')
})
