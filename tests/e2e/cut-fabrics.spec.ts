import { expect, test } from '@playwright/test'
import { addDoublecoCut } from '../doubleco-cut'
import { expectToFit } from './accounts-helpers'
import { addBrand, allow, signInAsAdmin } from './brand-helpers'

test('the warehouse fills in the fabric of cuts made in Doubleco', async ({
  page,
}, testInfo) => {
  test.setTimeout(60_000)
  const subdomain = addBrand()
  addDoublecoCut(subdomain)
  await signInAsAdmin(page, subdomain, 'fabric_warehouse')
  allow(subdomain, 'view_cost')
  await page.getByRole('link', { name: /2 potongan belum diisi kainnya/ }).click()

  await expect(page.getByLabel('Kode model, baris 1')).toHaveValue('W-001-WLF')
  await expect(page.getByLabel('Warna, baris 1')).toHaveValue('1 · Hitam')
  await expect(page.getByLabel('Kode model, baris 2')).toHaveValue('W-002-WLF')
  await page.getByLabel('Terpakai, baris 1').fill('350')
  await page.getByLabel('Satuan, baris 1').fill('cm')
  await page.getByLabel('Untuk berapa baju, baris 1').fill('4')
  await expect(page.getByText(/^= [\d,]+ yard untuk \d+ baju$/)).toBeVisible()
  await expectToFit(page, testInfo, 'cut-fabrics-shared')
  await page.getByLabel('Satuan, baris 1').fill('')
  await page.getByLabel('Untuk berapa baju, baris 1').fill('')
  await page.getByLabel('Terpakai, baris 1').fill('15')
  await page.getByLabel('Terpakai, baris 2').fill('6')
  await expect(page.getByText(/^Sisanya 20 yard/)).toBeVisible()
  await expectToFit(page, testInfo, 'cut-fabrics')
  await page.getByLabel('Terpakai, baris 2').fill('')
  await expect(page.getByText('1 kode diisi')).toBeVisible()
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page).toHaveURL(/\/fabrics$/)

  await page.goto('/')
  await expect(
    page.getByRole('link', { name: /1 potongan belum diisi kainnya/ }),
  ).toBeVisible()
  await page.goto('/products')
  await page.getByRole('link', { name: /W-001-WLF/ }).click()
  await page.getByRole('tab', { name: 'Potongan' }).click()
  const used = page.getByRole('list', { name: 'Kain dipakai' }).getByRole('listitem')
  await expect(used).toHaveCount(2)
  await expect(page.getByText('1 · Hitam').first()).toBeVisible()
  await expectToFit(page, testInfo, 'cut-with-its-fabric')
})
