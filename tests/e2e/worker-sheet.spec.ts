import { expect, test } from '@playwright/test'
import { expectToFit } from './accounts-helpers'
import { addBrand, signInAsOwnerOf } from './brand-helpers'

test('the owner fills in many workers at once', async ({ page }, testInfo) => {
  test.setTimeout(60_000)
  const subdomain = addBrand()
  await signInAsOwnerOf(page, subdomain)

  await page.goto('/workers')
  await page.getByRole('link', { name: 'Isi banyak pekerja' }).click()
  await page.getByRole('button', { name: 'Tempel dari Excel' }).click()
  await page
    .getByLabel('Baris dari Excel')
    .fill(
      [
        'Kode\tNama\tPekerjaan\tBank\tNo rekening\tAN\tSisa kasbon',
        '71\tYati Contoh\tJahit\tBank Contoh\t0001112223334\t\t150.000',
        '72\tDedi Contoh\tFinishing\tDANA\t0812000000\tIbu Dedi\t',
        '73\tSinta Contoh\tJahit\t\t\t\t',
      ].join('\n'),
    )
  await page.getByRole('button', { name: 'Masukkan 3 baris' }).click()
  await expect(page.getByText('3 pekerja diisi')).toBeVisible()
  await expectToFit(page, testInfo, 'worker-sheet')
  await page.getByRole('button', { name: 'Simpan' }).click()

  await expect(page.getByRole('link', { name: /Yati Contoh/ })).toBeVisible()
  await expect(page.getByText('150.000')).toBeVisible()
  await page.getByRole('link', { name: 'Isi banyak pekerja' }).click()
  const withoutAccount = page.getByRole('button', { name: /tanpa rekening$/ })
  await withoutAccount.scrollIntoViewIfNeeded()
  await expect(withoutAccount).toBeInViewport({ ratio: 1 })
  await page.getByLabel('Kode, baris 1').fill('71')
  await page.getByLabel('Sisa kasbon lama, baris 1').fill('5000')
  await expect(page.getByText('Sisa kasbon lamanya sudah pernah dicatat.')).toBeVisible()
  await expectToFit(page, testInfo, 'worker-sheet-known')
})
