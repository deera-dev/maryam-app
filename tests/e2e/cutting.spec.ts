import { expect, test } from '@playwright/test'
import { expectToFit } from './accounts-helpers'
import { addBrand, signInAsAdmin } from './brand-helpers'

test('an admin adds two cutters who share a first letter', async ({ page }, testInfo) => {
  await signInAsAdmin(page, addBrand())
  await page.goto('/settings/cutters')
  await expect(page.getByText('Belum ada tukang potong.')).toBeVisible()
  const cutters = page.getByRole('list', { name: 'Tukang potong' }).getByRole('listitem')
  for (const [name, initials] of [
    ['Wawan', 'W'],
    ['Wira', 'WI'],
  ] as const) {
    await page.getByRole('link', { name: 'Tambah tukang potong' }).click()
    await page.getByLabel('Nama tukang potong', { exact: true }).fill(name)
    await page.getByLabel('Inisial').focus()
    await expect(page.getByLabel('Inisial')).toHaveValue(initials)
    await expectToFit(page, testInfo, `cutter-new-${initials}`)
    await page.getByRole('button', { name: 'Simpan' }).click()
    await expect(cutters.filter({ hasText: name })).toBeVisible()
  }
  await expect(cutters).toHaveCount(2)
  await expectToFit(page, testInfo, 'cutter-list')
  await cutters.first().getByRole('link').click()
  await page.getByRole('tab', { name: 'Riwayat' }).click()
  await expect(page.getByText('Tukang potong ditambah')).toBeVisible()
  await expectToFit(page, testInfo, 'cutter-history')
})
