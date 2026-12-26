import { expect, type Page, test } from '@playwright/test'
import { expectToFit } from './accounts-helpers'
import { addBrand, addFabric, signInAsAdmin } from './brand-helpers'

async function paste(page: Page, label: string, text: string) {
  await page.getByLabel(label).evaluate((cell, copied) => {
    const clipboardData = new DataTransfer()
    clipboardData.setData('text/plain', copied)
    cell.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true }))
  }, text)
}

test('fabrics already there go in first, their missing price later', async ({
  page,
}, testInfo) => {
  test.setTimeout(90_000)
  const subdomain = addBrand()
  addFabric(subdomain)
  await signInAsAdmin(page, subdomain)
  await page.goto('/fabrics/openings')
  await expect(page.getByText('Belum ada stok awal bahan.')).toBeVisible()
  await page.getByRole('link', { name: 'Isi stok awal bahan' }).click()
  await page.getByLabel('Bahan, baris 1').fill('wolf')
  await page.getByRole('listbox', { name: 'Bahan' }).getByRole('option').click()
  await page.getByLabel('Jumlah, baris 1').fill('20')
  await page.getByLabel('Jumlah, baris 2').fill('10,5')
  await page.getByLabel('Harga per yard, baris 2').fill('20000')
  await page.getByLabel('Harga per yard, baris 2').blur()
  await expect(page.getByText(/^1 baris belum ada harganya/)).toBeVisible()
  await expect(page.getByText('Total 30,5 yard')).toBeVisible()
  await expectToFit(page, testInfo, 'fabric-opening-new')
  await page.getByRole('button', { name: 'Simpan' }).click()

  await expect(page.getByText('1 harga belum diisi')).toBeVisible()
  await expect(page.getByText('Rp 210.000').first()).toBeVisible()
  await expectToFit(page, testInfo, 'fabric-opening')
  await page.getByRole('link', { name: 'Isi harga' }).click()
  await page.getByLabel(/1 Hitam/).fill('19000')
  await expectToFit(page, testInfo, 'fabric-opening-prices')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByText('Rp 590.000')).toBeVisible()
  await expect(page.getByText('1 harga belum diisi')).toHaveCount(0)

  await page.getByRole('link', { name: 'Stok awal bahan' }).click()
  const openings = page.getByRole('table', { name: 'Stok awal bahan' })
  await expect(openings.locator('tbody tr')).toHaveCount(1)
  await expectToFit(page, testInfo, 'fabric-openings')
  await page.goto('/fabrics/openings/new')
  await page.getByLabel('Bahan, baris 1').fill('wolf')
  await page.getByRole('listbox', { name: 'Bahan' }).getByRole('option').click()
  await page.getByLabel('Jumlah, baris 1').fill('1')
  await expect(page.getByRole('region', { name: 'Sudah pernah diisi' })).toBeVisible()
  await expectToFit(page, testInfo, 'fabric-opening-again')
})

test('supplies already there come from Excel, and can be taken back', async ({
  page,
}, testInfo) => {
  const subdomain = addBrand()
  addFabric(subdomain)
  await signInAsAdmin(page, subdomain)
  await page.goto('/supplies/openings/new')
  await expect(page.getByLabel('Alat, baris 1')).toBeVisible()
  await paste(
    page,
    'Alat, baris 1',
    'Alat\tSisa\tHarga\nBenang contoh\t12\t8.000\nKancing contoh\t3\t',
  )
  await page.getByRole('button', { name: 'Daftarkan semuanya' }).click()
  await page.getByLabel('Jenis alat').first().selectOption({ index: 1 })
  const units = page.getByLabel('Satuan', { exact: true })
  await units.first().selectOption('Roll')
  await units.nth(1).selectOption('Pak')
  await expectToFit(page, testInfo, 'supply-opening-new')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByText('Rp 96.000').first()).toBeVisible()
  await page.getByRole('button', { name: 'Batalkan stok awal' }).click()
  const sheet = page.getByRole('dialog', { name: 'Batalkan stok awal' })
  await sheet.getByLabel('Alasan').fill('Salah hitung')
  await sheet.getByRole('button', { name: 'Batalkan stok awal' }).click()
  await expect(page.getByText(/Alasan: Salah hitung/)).toBeVisible()
  await expectToFit(page, testInfo, 'supply-opening-voided')
  await page.goto('/supplies/openings')
  await expect(page.getByText('Belum ada stok awal alat.')).toBeVisible()
  await expectToFit(page, testInfo, 'supply-openings')
})

test('old debts are typed once, then paid like any other', async ({ page }, testInfo) => {
  test.setTimeout(90_000)
  await signInAsAdmin(page, addBrand(), 'finance')
  await page.goto('/finance/debts/opening')
  await expect(page.getByLabel('Supplier, baris 1')).toBeVisible()
  await paste(
    page,
    'Supplier, baris 1',
    'Supplier\tNo nota\tTgl\tJatuh tempo\tSisa\nToko Kain Contoh\tNK-12\t2/11/2026\t2/1/2027\t1.500.000\n\t\t10 Nov 2026\t10/1/2027\t250.000',
  )
  await page.getByRole('button', { name: 'Daftarkan Toko Kain Contoh' }).click()
  await expect(page.getByText('Rp 1.750.000')).toBeVisible()
  await expectToFit(page, testInfo, 'old-debts-new')
  await page.getByRole('button', { name: 'Simpan' }).click()
  const debts = page.getByRole('table', { name: 'Tempo supplier' })
  await expect(debts.locator('tbody tr')).toHaveCount(2)
  await expectToFit(page, testInfo, 'debts-with-old')
  await debts.getByRole('row', { name: /NK-12/ }).getByRole('link').first().click()
  await expect(page.getByText('Utang dari sebelum aplikasi ini dipakai.')).toBeVisible()
  await expectToFit(page, testInfo, 'old-debt')
  await page.getByRole('link', { name: 'Bayar tempo' }).click()
  await expect(page.getByLabel('Jumlah dibayar')).toHaveValue('Rp 1.500.000')
  await page.goto('/finance')
  await expect(page.getByText('Rp 1.750.000')).toHaveCount(0)
})
