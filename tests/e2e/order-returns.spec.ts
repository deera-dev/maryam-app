import { expect, type Page, test } from '@playwright/test'
import { expectToFit } from './accounts-helpers'
import { addBrand, addGoodsForSale, signInAsAdmin } from './brand-helpers'

async function orderSets(page: Page, amount: string) {
  await page.getByRole('button', { name: 'Kode model' }).click()
  const picker = page.getByRole('dialog', { name: 'Pilih kode model' })
  await picker.getByRole('button', { name: /W-001-WLF/ }).click()
  await page.getByRole('button', { name: 'Selesai, 1 dipilih' }).click()
  const goods = page.getByRole('region', { name: 'W-001-WLF' })
  await goods
    .getByRole('group', { name: 'Jual per seri' })
    .getByLabel('Midi')
    .fill(amount)
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByRole('heading', { name: 'Reseller Contoh' })).toBeVisible()
}

async function sendNow(page: Page) {
  await page.getByRole('button', { name: 'Kirim', exact: true }).click()
  const sending = page.getByRole('dialog', { name: 'Kirim' })
  await sending.getByRole('button', { name: 'Kirim' }).click()
  await expect(page.getByRole('link', { name: 'Cetak surat jalan' })).toBeVisible()
}

test('a reseller stays within a limit, and part of an order comes back', async ({
  page,
}, testInfo) => {
  test.setTimeout(150_000)
  const subdomain = addBrand()
  addGoodsForSale(subdomain)
  await signInAsAdmin(page, subdomain)

  await page.goto('/resellers/new')
  await page.getByLabel('Nama reseller').fill('Reseller Contoh')
  await page.getByLabel('Wilayah').fill('Contoh Timur')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByText('Tersimpan')).toBeVisible()
  await page.goto('/resellers')
  await page.getByRole('link', { name: /Reseller Contoh/ }).click()
  await expect(page.getByText('Tanpa batas')).toBeVisible()
  await page.getByRole('button', { name: 'Atur batas utang' }).click()
  const limit = page.getByRole('dialog', { name: 'Atur batas utang' })
  await limit.getByLabel('Batas utang').fill('300000')
  await expectToFit(page, testInfo, 'debt-limit')
  await limit.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByText('Rp 300.000')).toBeVisible()
  await expectToFit(page, testInfo, 'reseller-debt')

  await page.getByRole('link', { name: 'Pesanan baru' }).last().click()
  await expect(page.getByText('Utangnya Rp 0 dari batas Rp 300.000.')).toBeVisible()
  await orderSets(page, '2')
  await expect(page.getByText(/utangnya jadi Rp 400\.000/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Kirim', exact: true })).toBeDisabled()
  await expectToFit(page, testInfo, 'order-over-limit')
  await page.getByRole('button', { name: 'Izinkan kirim' }).click()
  await expect(page.getByText(/^Diizinkan lewat batas utang/)).toBeVisible()
  await sendNow(page)
  await page.getByRole('button', { name: 'Catat pembayaran' }).click()
  await page
    .getByRole('dialog', { name: 'Catat pembayaran' })
    .getByRole('button', { name: 'Simpan' })
    .click()
  await expect(page.getByText('Lunas', { exact: true })).toBeVisible()

  await page.getByRole('link', { name: 'Retur barang' }).click()
  await page.getByRole('button', { name: 'Tambah 1 · Hitam' }).click()
  await expect(page.getByText('Pembeli jadi lebih bayar Rp 100.000.')).toBeVisible()
  await page.getByLabel('Alasan').fill('Jahitannya lepas')
  await expectToFit(page, testInfo, 'order-return-new')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByText('Retur 1 pcs')).toBeVisible()
  await expect(page.getByText(/^Uang kembali · /)).toBeVisible()
  await expectToFit(page, testInfo, 'order-returned')

  await page.getByRole('link', { name: 'Retur barang' }).click()
  await page.getByRole('button', { name: 'Tambah 2 · Putih' }).click()
  await page.getByText('Simpan dulu').click()
  await page.getByLabel('Alasan').fill('Salah warna')
  await expectToFit(page, testInfo, 'order-return-keep')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByText('Lebih bayar Rp 100.000', { exact: true })).toBeVisible()

  await page.goto('/orders/new')
  await page.getByRole('button', { name: 'Reseller', exact: true }).click()
  await page.getByRole('button', { name: /Reseller Contoh/ }).click()
  await orderSets(page, '1')
  await page.getByRole('button', { name: 'Pakai lebih bayar Rp 100.000' }).click()
  await expect(page.getByText(/^Dari lebih bayar PS-/)).toBeVisible()
  await expect(page.getByText('Kurang Rp 100.000')).toBeVisible()
  await expectToFit(page, testInfo, 'order-credit')

  await page.goto('/orders/returns')
  const returns = page.getByRole('table', { name: 'Retur pesanan' })
  await expect(returns.getByRole('link')).toHaveCount(2)
  await expectToFit(page, testInfo, 'order-returns')
  await returns
    .getByRole('row', { name: /Jahitannya lepas/ })
    .getByRole('link')
    .click()
  await expect(page.getByText('Rp 100.000 dari')).toBeVisible()
  await expectToFit(page, testInfo, 'order-return')
  await page.getByRole('button', { name: 'Batalkan retur' }).click()
  const voiding = page.getByRole('dialog', { name: 'Batalkan retur' })
  await voiding.getByLabel('Alasan').fill('Salah catat')
  await voiding.getByRole('button', { name: 'Batalkan retur' }).click()
  await expect(page.getByText(/Alasan: Salah catat/)).toBeVisible()

  await page.goto('/reports/sales')
  await expect(page.getByText('Rp 300.000').first()).toBeVisible()
})
