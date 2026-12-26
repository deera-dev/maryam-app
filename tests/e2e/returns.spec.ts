import { expect, type Page, type TestInfo, test } from '@playwright/test'
import { expectToFit } from './accounts-helpers'
import { addBrand, addStore, signInAsCashier } from './brand-helpers'

async function sellOneSet(page: Page, testInfo: TestInfo) {
  await page.goto('/sales/new')
  await page.getByRole('button', { name: /^Midi/ }).click()
  const picker = page.getByRole('dialog', { name: 'W-001-WLF' })
  await picker.getByRole('button', { name: 'Masukkan' }).click()
  await expect(picker).toBeHidden()
  if (testInfo.project.name.startsWith('phone')) {
    await page.getByRole('button', { name: 'Keranjang' }).click()
  }
  await page.getByRole('button', { name: 'Bayar' }).click()
  await expect(page.getByRole('heading', { name: /^ST-/ })).toBeVisible()
}

test('a buyer brings one piece back, and the drawer is closed after that', async ({
  page,
}, testInfo) => {
  test.setTimeout(90_000)
  const subdomain = addBrand()
  addStore(subdomain)
  await signInAsCashier(page, subdomain)
  await sellOneSet(page, testInfo)

  await page.getByRole('link', { name: 'Retur barang' }).click()
  await page.getByRole('button', { name: 'Tambah 1 · Hitam' }).click()
  await expect(page.getByText(/^Rp.250.000$/)).toBeVisible()
  await expectToFit(page, testInfo, 'return-new')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByRole('heading', { name: /^RT-/ })).toBeVisible()
  await expectToFit(page, testInfo, 'return')
  await page.getByRole('link', { name: /^(Cara cetak lain|Cetak struk)$/ }).click()
  const receipt = page.getByRole('article', { name: /^Struk RT-/ })
  await expect(receipt).toContainText('Rp 250.000')
  await expectToFit(page, testInfo, 'return-receipt')
  await page.getByRole('link', { name: /^RT-/ }).click()
  await page.getByRole('link', { name: /^Buka ST-/ }).click()
  await expect(page.getByText('Ada retur')).toBeVisible()
  await expectToFit(page, testInfo, 'sale-returned')
  await page.goto('/sales/returns')
  await expect(page.getByRole('table', { name: 'Retur' })).toContainText('250.000')
  await expectToFit(page, testInfo, 'returns')

  await page.goto('/')
  await page.getByRole('link', { name: 'Tutup kas' }).click()
  await page.getByLabel('Uang di laci sekarang').fill('240000')
  await expect(page.getByText(/^Kurang Rp.10.000$/)).toBeVisible()
  await page.getByLabel('Catatan selisih').fill('Salah kembalian')
  await expectToFit(page, testInfo, 'closing-new')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByRole('heading', { name: /^TK-/ })).toBeVisible()
  await expectToFit(page, testInfo, 'closing')
  await page.goto('/cash-closings')
  await expect(page.getByRole('table', { name: 'Riwayat tutup kas' })).toContainText(
    '-10.000',
  )
  await expectToFit(page, testInfo, 'closings')
})
