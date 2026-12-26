import { expect, type Page, test } from '@playwright/test'
import { expectToFit } from './accounts-helpers'
import { addBrand, addGoodsForSale, signInAsAdmin } from './brand-helpers'

async function pickModel(page: Page) {
  await page.getByRole('button', { name: 'Kode model' }).click()
  const picker = page.getByRole('dialog', { name: 'Pilih kode model' })
  await picker.getByRole('button', { name: /W-001-WLF/ }).click()
  await page.getByRole('button', { name: 'Selesai, 1 dipilih' }).click()
  return page.getByRole('region', { name: 'W-001-WLF' })
}

async function stockShown(page: Page) {
  await page.goto('/products')
  return page.getByRole('list', { name: 'Produk' })
}

test('an order of a reseller goes from new to received and paid', async ({
  page,
}, testInfo) => {
  test.setTimeout(120_000)
  const subdomain = addBrand()
  addGoodsForSale(subdomain)
  await signInAsAdmin(page, subdomain)

  await page.goto('/orders')
  await expect(page.getByText('Belum ada pesanan.')).toBeVisible()
  await page.getByRole('link', { name: 'Pesanan baru' }).last().click()
  await page.getByRole('link', { name: 'Tambah reseller' }).click()
  await page.getByLabel('Nama reseller').fill('Reseller Contoh')
  await page.getByLabel('Wilayah').fill('Contoh Timur')
  await expectToFit(page, testInfo, 'reseller-new')
  await page.getByRole('button', { name: 'Simpan' }).click()

  await page.getByRole('button', { name: 'Reseller', exact: true }).click()
  await page.getByRole('button', { name: /Reseller Contoh/ }).click()
  const goods = await pickModel(page)
  const sets = goods.getByRole('group', { name: 'Jual per seri' })
  await sets.getByLabel('Midi').fill('6')
  await expect(
    goods.getByText('Kurang: 1 · Hitam (1 pcs), 2 · Putih (1 pcs)'),
  ).toBeVisible()
  await expectToFit(page, testInfo, 'order-short')
  await sets.getByLabel('Midi').fill('2')
  await goods.getByRole('button', { name: 'Tambah satuan' }).click()
  await goods.getByRole('group', { name: '1 · Hitam' }).getByLabel('Jumbo').fill('1')
  await goods.getByRole('button', { name: 'Ubah harga' }).click()
  await page.getByLabel('Potongan harga').fill('20000')
  await expect(page.getByText('Rp 500.000')).toBeVisible()
  await expectToFit(page, testInfo, 'order-new')
  await page.getByRole('button', { name: 'Simpan' }).click()

  await expect(page.getByRole('heading', { name: 'Reseller Contoh' })).toBeVisible()
  await expectToFit(page, testInfo, 'order-saved')
  await page.getByRole('button', { name: 'Sudah dikemas' }).click()
  await expect(page.getByRole('button', { name: 'Balikin ke Baru' })).toBeVisible()
  await page.getByRole('button', { name: 'Kirim', exact: true }).click()
  const sending = page.getByRole('dialog', { name: 'Kirim' })
  await sending.getByLabel('Kurir').fill('Kurir Contoh')
  await expectToFit(page, testInfo, 'order-send')
  await sending.getByRole('button', { name: 'Kirim' }).click()

  await page.getByRole('link', { name: 'Cetak surat jalan' }).click()
  await expect(page.getByText('Yang menerima')).toBeVisible()
  await expectToFit(page, testInfo, 'order-print')
  await page.goBack()
  await page.getByRole('button', { name: 'Sudah diterima' }).click()
  await page.getByRole('button', { name: 'Catat pembayaran' }).click()
  const paying = page.getByRole('dialog', { name: 'Catat pembayaran' })
  await expect(paying.getByLabel('Jumlah uang')).toHaveValue(/500/)
  await expectToFit(page, testInfo, 'order-pay')
  await paying.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByText('Lunas', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Balikin ke Dikirim' })).toBeVisible()
  await expectToFit(page, testInfo, 'order-paid')

  await expect(await stockShown(page)).toContainText('15 pcs')
  await page.goto('/orders')
  await expectToFit(page, testInfo, 'orders')
  await page.getByRole('link', { name: /Reseller Contoh/ }).click()
  await page.getByRole('button', { name: 'Batalkan pesanan' }).click()
  const voiding = page.getByRole('dialog', { name: 'Batalkan pesanan' })
  await voiding.getByLabel('Alasan').fill('Tidak jadi')
  await voiding.getByRole('button', { name: 'Batalkan pesanan' }).click()
  await expect(page.getByText(/Alasan: Tidak jadi/)).toBeVisible()
  await expect(await stockShown(page)).toContainText('20 pcs')
})

test('an online order is paid when it is written down', async ({ page }, testInfo) => {
  const subdomain = addBrand()
  addGoodsForSale(subdomain)
  await signInAsAdmin(page, subdomain)
  await page.goto('/orders/new')
  await page.getByText('Online', { exact: true }).click()
  await page.getByLabel('Nama pembeli').fill('Pembeli Contoh')
  const goods = await pickModel(page)
  await goods.getByRole('group', { name: 'Jual per seri' }).getByLabel('Midi').fill('1')
  await page.getByText('Sudah lunas').click()
  await expectToFit(page, testInfo, 'order-online')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByText('Lunas', { exact: true })).toBeVisible()

  await page.goto('/')
  await page.getByText('pesanan belum dikirim').click()
  await expect(page.getByRole('table', { name: 'Pesanan' })).toContainText(
    'Pembeli Contoh',
  )
})
