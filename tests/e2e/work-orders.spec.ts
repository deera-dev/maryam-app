import { expect, test } from '@playwright/test'
import { expectToFit } from './accounts-helpers'
import { addBrand, addStock, signInAsAdmin } from './brand-helpers'

test('an admin prints a work order, then fills in its cut', async ({
  page,
}, testInfo) => {
  test.setTimeout(60_000)
  const subdomain = addBrand()
  addStock(subdomain)
  await signInAsAdmin(page, subdomain)
  await page.goto('/cutting/orders')
  await expect(page.getByText(/^Belum ada kartu WO/)).toBeVisible()
  await expectToFit(page, testInfo, 'work-orders-empty')
  await page.getByRole('link', { name: 'Bikin WO' }).click()
  await expect(page.getByLabel('Tukang potong')).toHaveValue(/.+/)
  await page.getByRole('button', { name: 'Bahan utama' }).click()
  const picker = page.getByRole('dialog', { name: 'Pilih bahan' })
  await picker.getByRole('button', { name: /Wolfis/ }).click()
  await expect(page.getByText('W-001-WLF')).toBeVisible()
  await page.getByText('Midi', { exact: true }).click()
  await page.getByLabel('Kode pola (boleh kosong)').fill('pola-1')
  await page.getByText('Ada perubahan').click()
  await page.getByLabel('Perubahannya').fill('Lengan 2 cm lebih pendek')
  await page.getByLabel('Tambah foto sampel').setInputFiles({
    name: 'sample.png',
    mimeType: 'image/png',
    buffer: Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      'base64',
    ),
  })
  await expect(page.getByRole('button', { name: 'Ganti foto' })).toBeVisible()
  await expectToFit(page, testInfo, 'work-order-new')
  await page.getByRole('button', { name: 'Simpan' }).click()

  const sheet = page.getByRole('article', { name: 'W-001-WLF' })
  await expect(sheet.getByText('ADA PERUBAHAN')).toBeVisible()
  await expect(sheet.getByText('POLA-1')).toBeVisible()
  await expect(sheet.getByRole('img', { name: 'Foto sampel' })).toBeVisible()
  await sheet.screenshot({ path: testInfo.outputPath('work-order-print.png') })

  await page.goto('/cutting/orders')
  await page.getByRole('link', { name: /W-001-WLF/ }).click()
  await expect(page.getByText('Lengan 2 cm lebih pendek')).toBeVisible()
  await expectToFit(page, testInfo, 'work-order')
  await page.getByRole('link', { name: 'Isi hasil potong' }).click()
  await page.getByRole('textbox', { name: '1 · Hitam' }).fill('14')
  await page.getByLabel('Midi').fill('7')
  await expect(page.getByLabel('Jumbo')).toHaveCount(0)
  await expectToFit(page, testInfo, 'work-order-cut')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByRole('heading', { name: 'W-001-WLF' })).toBeVisible()

  await page.getByRole('tab', { name: 'Potongan' }).click()
  await expect(page.getByRole('link', { name: 'Lihat kartu WO' })).toBeVisible()
  await page.getByRole('link', { name: 'Betulkan potongan' }).click()
  await expect(page.getByLabel(/^BL-1, masuk/)).toHaveValue('10')
  await page.getByLabel(/^BL-2, masuk/).fill('2')
  await page.getByLabel('Midi').fill('6')
  await page.getByLabel('Alasan').fill('Salah hitung')
  await expectToFit(page, testInfo, 'cut-correction')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await page.getByRole('tab', { name: 'Potongan' }).click()
  await expect(page.getByText('6 pcs').first()).toBeVisible()
  await page.getByRole('tab', { name: 'Riwayat' }).click()
  await expect(page.getByText('Alasan: Salah hitung').first()).toBeVisible()

  await page.goto('/cutting/orders')
  await expect(page.getByText('Sudah dipotong')).toBeVisible()
  await expectToFit(page, testInfo, 'work-orders')
  await page.getByRole('link', { name: /W-001-WLF/ }).click()
  await page.getByRole('tab', { name: 'Riwayat' }).click()
  await expect(page.getByText('WO dibuat')).toBeVisible()
  await expect(page.getByRole('tabpanel').getByText('Lihat hasil potong')).toHaveCount(0)
})
