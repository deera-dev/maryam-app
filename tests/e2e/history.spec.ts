import { expect, test } from '@playwright/test'
import { runSql } from '../run-sql'
import { expectHeading, expectToFit, newUsername, signUp } from './accounts-helpers'
import { addBrand } from './brand-helpers'

test('an owner finds who changed what, and opens it', async ({ page }, testInfo) => {
  addBrand()
  const username = newUsername()
  await signUp(page, username)
  runSql(`select private.make_owner('${username}')`)
  await page.getByRole('button', { name: 'Cek lagi' }).click()
  await expectHeading(page, 'Halo')

  const supplier = `Toko ${username}`
  await page.goto('/suppliers/new')
  await page.getByLabel('Nama supplier').fill(supplier)
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByRole('link', { name: supplier })).toBeVisible()

  await page.goto('/settings')
  await page.getByRole('link', { name: 'Riwayat', exact: true }).click()
  const list = page.getByRole('table', { name: 'Riwayat' })
  await expect(list.locator('tbody tr').first()).toBeVisible()
  await expectToFit(page, testInfo, 'history')

  await page.getByRole('searchbox').fill(supplier)
  await expect(list.getByRole('link')).toHaveCount(1)
  await page.getByRole('button', { name: 'Filter' }).click()
  await page.getByRole('dialog').getByText('Ditambah', { exact: true }).click()
  await expectToFit(page, testInfo, 'history-filter')
  await page.getByRole('dialog').getByRole('button', { name: 'Tampilkan' }).click()
  await expect(list.getByRole('link')).toHaveCount(1)
  await page.getByRole('button', { name: 'Daftar' }).click()
  await expect(page.getByRole('list', { name: 'Riwayat' })).toContainText(supplier)
  await expectToFit(page, testInfo, 'history-cards')

  await page.getByRole('link', { name: `Supplier ${supplier}` }).click()
  await expectHeading(page, supplier)
})
