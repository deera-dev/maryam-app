import { expect, type Page } from '@playwright/test'
import { type Crew, save } from './people'

async function setPrices(owner: Page) {
  await owner.goto('/products/prices')
  await owner.getByRole('button', { name: /^Tambah 1 kode/ }).click()
  await owner.getByLabel('Midi, baris 1').fill('100000')
  await owner.getByLabel('Jumbo, baris 1').fill('120000')
  await save(owner)
  await expect(owner.getByRole('list', { name: 'Produk' })).toBeVisible()
}

async function receiveAndSend(page: Page) {
  await page.goto('/')
  await page.getByRole('link', { name: '1 serahan ke gudang belum diterima' }).click()
  await page.getByRole('button', { name: 'Semua sesuai' }).click()
  await page.getByRole('link', { name: 'Kirim ke toko' }).click()
  await page.getByRole('button', { name: /^W-001-WLF/ }).click()
  await page.getByRole('group', { name: '1 · Hitam' }).getByLabel('Midi').fill('5')
  await page.getByRole('group', { name: '1 · Hitam' }).getByLabel('Jumbo').fill('0')
  await page.getByRole('group', { name: '2 · Putih' }).getByLabel('Midi').fill('5')
  await page.getByRole('group', { name: '2 · Putih' }).getByLabel('Jumbo').fill('0')
  await save(page)
  await expect(page.getByText('Gudang jadi ke Toko 1')).toBeVisible()
  await expect(page.getByText('10 pcs').first()).toBeVisible()
}

async function sellAtTheStore(page: Page) {
  await page.goto('/')
  await page.getByRole('link', { name: '1 kiriman belum diterima' }).click()
  await page.getByRole('button', { name: 'Semua sesuai' }).click()
  await expect(page.getByText('Diterima').first()).toBeVisible()
  await page.goto('/sales/new')
  await page.getByRole('button', { name: /^Midi/ }).click()
  await page.getByRole('button', { name: /^Midi/ }).click()
  const basket = page.getByRole('button', { name: 'Keranjang', exact: true })
  if (await basket.isVisible()) await basket.click()
  await page.getByRole('button', { name: 'Bayar' }).click()
  const last = page.getByRole('region', { name: 'Penjualan terakhir' })
  await expect(last).toContainText(/Rp.400\.000/)
  await page.getByRole('link', { name: 'Buka penjualannya' }).click()
  await page.getByRole('link', { name: 'Retur barang' }).click()
  await page.getByRole('button', { name: 'Tambah 1 · Hitam' }).click()
  await save(page)
  await expect(page.getByRole('heading', { name: /^RT-/ })).toBeVisible()
  await page.goto('/cash-closings/new')
  await page.getByLabel('Uang di laci sekarang').fill('800000')
  await save(page)
  await expect(page.getByRole('heading', { name: /^TK-/ })).toBeVisible()
}

async function sellToAReseller(page: Page) {
  await page.goto('/resellers/new')
  await page.getByLabel('Nama reseller').fill('Reseller Contoh')
  await page.getByLabel('Wilayah').fill('Contoh Timur')
  await save(page)
  await expect(page).not.toHaveURL(/new/)
  await page.goto('/orders/new')
  await page.getByRole('button', { name: 'Reseller', exact: true }).click()
  await page.getByRole('button', { name: /Reseller Contoh/ }).click()
  await page.getByRole('button', { name: 'Kode model' }).click()
  await page
    .getByRole('dialog', { name: 'Pilih kode model' })
    .getByRole('button', { name: /W-001-WLF/ })
    .click()
  await page.getByRole('button', { name: 'Selesai, 1 dipilih' }).click()
  const goods = page.getByRole('region', { name: 'W-001-WLF' })
  await goods.getByRole('group', { name: 'Jual per seri' }).getByLabel('Jumbo').fill('5')
  await save(page)
  await expect(page.getByRole('heading', { name: 'Reseller Contoh' })).toBeVisible()
  await page.getByRole('button', { name: 'Kirim', exact: true }).click()
  await page
    .getByRole('dialog', { name: 'Kirim' })
    .getByRole('button', { name: 'Kirim' })
    .click()
  await page.getByRole('button', { name: 'Catat pembayaran' }).click()
  const paying = page.getByRole('dialog', { name: 'Catat pembayaran' })
  await paying.getByLabel('Uangnya masuk ke').selectOption('Rekening contoh')
  await paying.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByText('Lunas', { exact: true })).toBeVisible()
}

export async function sell(crew: Crew) {
  await setPrices(crew.owner)
  await receiveAndSend(crew.goods)
  await sellAtTheStore(crew.cashier)
  await sellToAReseller(crew.goods)
}
