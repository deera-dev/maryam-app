import { expect, type Page, test } from '@playwright/test'
import { expectToFit } from './accounts-helpers'
import { addBrand, addCodesForSale, signInAsCashier } from './brand-helpers'

const chipOf = (page: Page, code: string, size: string) =>
  page
    .getByRole('list', { name: 'Pilih barang' })
    .getByRole('listitem')
    .filter({ hasText: code })
    .getByRole('button', { name: new RegExp(`^${size}`) })

test('three codes are sold in six presses, and the next buyer can start', async ({
  page,
}, testInfo) => {
  test.setTimeout(60_000)
  const subdomain = addBrand()
  addCodesForSale(subdomain, 12)
  const isPhone = testInfo.project.name.startsWith('phone')
  await signInAsCashier(page, subdomain)

  await page.getByRole('link', { name: 'Jual' }).first().click()
  for (const code of ['W-002-WLF', 'W-003-WLF', 'W-012-WLF']) {
    await chipOf(page, code, 'Midi').click()
    await expect(chipOf(page, code, 'Midi')).toContainText('1 seri di keranjang')
  }
  await expect(page.getByText('1 seri W-012-WLF Midi masuk keranjang')).toBeVisible()
  await expectToFit(page, testInfo, 'quick-sale-catalog')
  if (isPhone) await page.getByRole('button', { name: 'Keranjang', exact: true }).click()
  await page.getByRole('button', { name: 'Bayar' }).click()

  const last = page.getByRole('region', { name: 'Penjualan terakhir' })
  await expect(last).toContainText(/ST-.+ tersimpan, Rp.1\.200\.000/)
  await expect(last).toBeInViewport()
  await expect(last.getByRole('article', { name: /^Struk ST-/ })).toBeVisible()

  await chipOf(page, 'W-002-WLF', 'Midi').click()
  await expect(last).toBeHidden()
  if (isPhone) await page.getByRole('button', { name: 'Keranjang', exact: true }).click()
  await page.getByLabel('Uang diterima').fill('500000')
  await page.getByRole('button', { name: 'Bayar' }).click()
  await expect(last).toContainText(/Kembalian Rp.100\.000/)
  await expect(last).toBeInViewport()
  await expect(chipOf(page, 'W-002-WLF', 'Midi')).toContainText('4 seri')
  await expectToFit(page, testInfo, 'quick-sale-next')

  await page.goBack()
  await expect(page.getByRole('heading', { name: 'Halo' })).toBeVisible()
})

test('photos have the same size buttons', async ({ page }, testInfo) => {
  test.setTimeout(60_000)
  const subdomain = addBrand()
  addCodesForSale(subdomain, 4)
  await signInAsCashier(page, subdomain)
  await page.goto('/sales/new')
  await page.getByRole('button', { name: 'Foto' }).click()
  await chipOf(page, 'W-002-WLF', 'Jumbo').click()
  await expect(chipOf(page, 'W-002-WLF', 'Jumbo')).toContainText('1 seri di keranjang')
  await expectToFit(page, testInfo, 'quick-sale-photos')
  await page.getByRole('button', { name: 'Batalkan' }).click()
  await expect(chipOf(page, 'W-002-WLF', 'Jumbo')).not.toContainText('keranjang')
})
