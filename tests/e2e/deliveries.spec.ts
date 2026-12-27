import { expect, test } from '@playwright/test'
import { expectToFit } from './accounts-helpers'
import { addBrand, addCut, signInAsAdmin } from './brand-helpers'

test('goods go from the warehouse to a store, one of them missing', async ({
  page,
}, testInfo) => {
  test.setTimeout(90_000)
  const subdomain = addBrand()
  addCut(subdomain)
  await signInAsAdmin(page, subdomain)
  const pickModel = async (code: string) => {
    await page.getByRole('button', { name: 'Kode model' }).click()
    const picker = page.getByRole('dialog', { name: 'Pilih kode model' })
    await picker.getByRole('button', { name: new RegExp(code) }).click()
  }
  const black = page.getByRole('group', { name: '1 · Hitam' })

  await page.goto('/stock/openings/new')
  await page.getByLabel('Lokasi').selectOption('Gudang jadi')
  await page.getByLabel('Kode model, baris 1').fill('w-001-wlf')
  await page.getByLabel('Kode model, baris 1').press('Enter')
  await page.getByLabel('Midi, baris 1').fill('5')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByRole('table', { name: 'Stok awal' })).toContainText('5')

  await page.goto('/deliveries')
  await expect(page.getByText('Belum ada surat jalan.')).toBeVisible()
  await page.getByRole('link', { name: 'Kirim barang' }).last().click()
  await page.getByLabel('Dari', { exact: true }).selectOption('Gudang jadi')
  await page.getByLabel('Ke', { exact: true }).selectOption('Toko 1')
  await pickModel('W-001-WLF')
  await expectToFit(page, testInfo, 'delivery-picker')
  await page.getByRole('button', { name: 'Selesai, 1 dipilih' }).click()
  await page.getByRole('button', { name: 'Isi semua yang ada' }).click()
  await expect(black.getByLabel('Midi')).toHaveValue('5')
  await expectToFit(page, testInfo, 'delivery-new')
  await page.getByRole('button', { name: 'Simpan' }).click()

  await expect(page.getByText('Gudang jadi ke Toko 1')).toBeVisible()
  await expectToFit(page, testInfo, 'delivery-sent')
  await page.getByRole('link', { name: 'Cetak surat jalan' }).click()
  await expect(page.getByText('Yang menerima')).toBeVisible()
  await expectToFit(page, testInfo, 'delivery-print')
  await page.goBack()

  await page.getByRole('link', { name: 'Terima kiriman' }).click()
  await expect(page.getByRole('button', { name: 'Semua sesuai' })).toBeVisible()
  await black.getByLabel('Midi').fill('4')
  await page.getByLabel('Alasan').selectOption('Hilang')
  await expectToFit(page, testInfo, 'delivery-receive')
  await page.getByRole('button', { name: 'Terima, 1 beda' }).click()
  await expect(page.getByText('Ada selisih')).toBeVisible()
  await expectToFit(page, testInfo, 'delivery-difference')

  await page.goto('/')
  await page.getByText('surat jalan ada selisihnya').click()
  await expect(page.getByRole('table', { name: 'Surat jalan' })).toContainText('Toko 1')
  await expectToFit(page, testInfo, 'deliveries')
  await page.getByRole('link', { name: /Gudang jadi ke Toko 1/ }).click()
  await page.getByRole('button', { name: 'Masih di Gudang jadi' }).click()
  await expect(page.getByText(/Kembali ke stok pengirim/)).toBeVisible()

  await page.goto('/products')
  const stock = page.getByRole('list', { name: 'Produk' })
  await expect(stock).toContainText('W-001-WLF')
  await stock.getByRole('link').click()
  await page.getByRole('tab', { name: 'Stok' }).click()
  await expect(page.getByText('Gudang jadi', { exact: true })).toBeVisible()
  await expect(page.getByText('Toko 1', { exact: true })).toBeVisible()

  await page.goto('/deliveries')
  await page.getByRole('link', { name: /Gudang jadi ke Toko 1/ }).click()
  await page.getByRole('button', { name: 'Batalkan penerimaan' }).click()
  const undoing = page.getByRole('dialog', { name: 'Batalkan penerimaan' })
  await undoing.getByLabel('Alasan').fill('Salah hitung')
  await expectToFit(page, testInfo, 'receipt-undo')
  await undoing.getByRole('button', { name: 'Batalkan penerimaan' }).click()
  await expect(page.getByRole('link', { name: 'Terima kiriman' })).toBeVisible()
})
