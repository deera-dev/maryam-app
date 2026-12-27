import { expect, test } from '@playwright/test'
import { expectToFit } from './accounts-helpers'
import { addBrand, addCut, signInAsOwnerOf } from './brand-helpers'

test('the owner closes the year and codes start again', async ({ page }, testInfo) => {
  test.setTimeout(60_000)
  const subdomain = addBrand()
  addCut(subdomain)
  await signInAsOwnerOf(page, subdomain)

  await page.goto('/settings')
  await page.getByRole('link', { name: 'Tutup buku' }).click()
  await expect(page.getByText('1 kode')).toBeVisible()
  await expectToFit(page, testInfo, 'year-closing')
  await page.getByRole('button', { name: /^Tutup buku \d{4}$/ }).click()
  const sheet = page.getByRole('dialog')
  await expect(sheet.getByText(/mulai lagi dari 001/)).toBeVisible()
  await expectToFit(page, testInfo, 'year-closing-sheet')
  await sheet.getByRole('button', { name: /^Tutup buku \d{4}$/ }).click()
  await expect(page.getByText('Sudah ditutup')).toBeVisible()
  await expectToFit(page, testInfo, 'year-closed')

  await page.getByRole('button', { name: /^Buka lagi \d{4}$/ }).click()
  await page.getByRole('dialog').getByRole('button').last().click()
  await expect(page.getByRole('button', { name: /^Tutup buku \d{4}$/ })).toBeVisible()
})
