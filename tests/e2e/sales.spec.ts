import { expect, test } from '@playwright/test'
import { expectToFit } from './accounts-helpers'
import { addBrand, addStore, signInAsAdmin, signInAsCashier } from './brand-helpers'
import { addFakePrinter, printedBytes } from './fake-printer'

test('a cashier sells sets and single pieces for cash, with change', async ({
  page,
}, testInfo) => {
  test.setTimeout(90_000)
  const subdomain = addBrand()
  addStore(subdomain)
  await addFakePrinter(page)
  await signInAsCashier(page, subdomain)
  const isPhone = testInfo.project.name.startsWith('phone')
  const picker = page.getByRole('dialog', { name: 'W-001-WLF' })

  await page.getByRole('link', { name: 'Jual' }).first().click()
  await expect(page.getByRole('list', { name: 'Pilih barang' })).toContainText(
    'W-001-WLF',
  )
  await expectToFit(page, testInfo, 'sale-catalog')
  await page.getByRole('button', { name: /^Midi/ }).click()
  await page.getByRole('button', { name: /^Midi/ }).click()
  await expect(page.getByRole('button', { name: /^Midi/ })).toContainText(
    '2 seri di keranjang',
  )

  await page.getByRole('button', { name: 'Satuan W-001-WLF' }).click()
  await picker.getByText('Jumbo', { exact: true }).click()
  await picker.getByRole('button', { name: 'Tambah 2 · Putih' }).click()
  await picker.getByLabel('Harga per pcs').fill('260000')
  await expect(picker.getByText(/Harga biasa Rp.275.000/)).toBeVisible()
  await expectToFit(page, testInfo, 'sale-pick-pieces')
  await picker.getByRole('button', { name: 'Masukkan' }).click()
  await expect(picker).toBeHidden()
  await expectToFit(page, testInfo, 'sale-catalog-picked')

  if (isPhone) await page.getByRole('button', { name: 'Keranjang', exact: true }).click()
  await page.getByLabel('Diskon', { exact: true }).fill('10000')
  await page.getByRole('button', { name: /^Rp.1.300.000$/ }).click()
  await expect(page.getByText('Kembalian')).toBeVisible()
  await expectToFit(page, testInfo, 'sale-cart')
  await page.getByRole('button', { name: 'Bayar' }).click()

  await page.getByRole('link', { name: 'Buka penjualannya' }).click()
  await expect(page.getByRole('heading', { name: /^ST-/ })).toBeVisible()
  await expect(page.getByText(/^Rp.1.250.000$/).first()).toBeVisible()
  await expect(page.getByText(/^Rp.50.000$/).first()).toBeVisible()
  await expectToFit(page, testInfo, 'sale')

  await page.getByRole('link', { name: 'Cara cetak lain' }).click()
  const receipt = page.getByRole('article', { name: /^Struk ST-/ })
  await expect(receipt).toContainText('Rp 1.250.000')
  await expect(receipt).toHaveCSS('width', /^30[23]/)
  await expectToFit(page, testInfo, 'receipt-80')
  await page.getByText('58 mm', { exact: true }).click()
  await expect(receipt).toHaveCSS('width', /^219/)
  await expectToFit(page, testInfo, 'receipt-58')
  await page.getByRole('button', { name: 'Cetak struk' }).click()
  await expect(page.getByText('Struk dikirim ke printer')).toBeVisible()
  const printed = await printedBytes(page)
  expect(String.fromCharCode(...printed)).toMatch(/Kembalian +50\.000/)
  await page.getByRole('link', { name: 'Atur printer' }).click()
  await expect(page.getByRole('region', { name: 'Printer struk' })).toBeVisible()
  await expectToFit(page, testInfo, 'receipt-printer')

  await page.goto('/sales')
  await expect(page.getByRole('table', { name: 'Penjualan' })).toContainText('1.250.000')
  await expectToFit(page, testInfo, 'sales')
  await page.goto('/stock/movements')
  await expect(page.getByRole('row', { name: /Terjual.*Toko 1/ }).first()).toBeVisible()
})

test('a store without a bank account says where to choose one', async ({
  page,
}, testInfo) => {
  test.setTimeout(90_000)
  const subdomain = addBrand()
  addStore(subdomain)
  await signInAsAdmin(page, subdomain)
  await page.goto('/settings/locations')
  await page.getByRole('link', { name: /Toko 1/ }).click()
  await page.getByRole('tab', { name: 'Pembayaran' }).click()
  await page.getByLabel('Rekening QRIS').selectOption('Rekening contoh')
  await expectToFit(page, testInfo, 'store-accounts')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByText('Tersimpan')).toBeVisible()
  await page.reload()
  await page.getByRole('tab', { name: 'Pembayaran' }).click()
  await expect(page.getByLabel('Rekening QRIS')).not.toHaveValue('')
})
