import { expect, test } from '@playwright/test'
import { expectToFit } from './accounts-helpers'
import {
  addBrand,
  addCut,
  addPassedPieces,
  giveRole,
  signInAsAdmin,
} from './brand-helpers'

test('sets the jobs of finishing and their wages', async ({ page }, testInfo) => {
  test.setTimeout(60_000)
  const subdomain = addBrand()
  addCut(subdomain)
  await signInAsAdmin(page, subdomain)

  await page.goto('/settings/finishing-tasks')
  await expect(page.getByText('Belum ada pekerjaan finishing.')).toBeVisible()
  for (const name of ['Setrika', 'Pasang kancing']) {
    await page.getByRole('link', { name: 'Tambah pekerjaan' }).click()
    await page.getByLabel('Pekerjaan', { exact: true }).fill(name)
    await page.getByRole('button', { name: 'Simpan' }).click()
    await expect(page.getByRole('link', { name: new RegExp(name) })).toBeVisible()
  }
  await expectToFit(page, testInfo, 'finishing-tasks')

  await page.goto('/settings/finishing-rates')
  await page.getByRole('tab', { name: 'Ubah umum' }).click()
  await page.getByLabel('Setrika').fill('500')
  await page.getByLabel('Pasang kancing').fill('300')
  await expectToFit(page, testInfo, 'finishing-rates')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByText('Tersimpan')).toBeVisible()
  await page.getByRole('tab', { name: 'Khusus model' }).click()
  await page.getByRole('button', { name: 'Kode model' }).click()
  await page
    .getByRole('dialog', { name: 'Pilih kode model' })
    .getByRole('button', { name: /W-001-WLF/ })
    .click()
  await expect(page.getByText('Umum Rp 500')).toBeVisible()
  await page.getByLabel('Setrika').fill('800')
  await expectToFit(page, testInfo, 'finishing-model-rates')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByLabel('Setrika')).toHaveValue('Rp 800')
  await page.getByRole('tab', { name: 'Daftar upah' }).click()
  const rates = page.getByRole('list', { name: 'Daftar upah' })
  await expect(rates.getByRole('listitem')).toHaveCount(3)
  await expect(rates).toContainText('W-001-WLF')
  await expectToFit(page, testInfo, 'finishing-rate-list')
})

test('finished goods go to the warehouse and into stock', async ({ page }, testInfo) => {
  test.setTimeout(60_000)
  const subdomain = addBrand()
  addCut(subdomain)
  addPassedPieces(subdomain)
  await signInAsAdmin(page, subdomain)

  await page.goto('/finishing/batches')
  await expect(page.getByText('Belum ada barang yang diserahkan.')).toBeVisible()
  await page.getByRole('link', { name: 'Serahkan barang' }).last().click()
  await page.getByLabel('Tempat tujuan').selectOption('Gudang jadi')
  await page.getByRole('button', { name: 'Kode model' }).click()
  const picker = page.getByRole('dialog', { name: 'Pilih kode model' })
  await picker.getByRole('button', { name: /10 pcs di finishing/ }).click()
  await expectToFit(page, testInfo, 'finishing-picker')
  await picker.getByRole('button', { name: 'Selesai, 1 dipilih' }).click()
  await page.getByRole('button', { name: 'Isi semua yang ada' }).click()
  await expectToFit(page, testInfo, 'finishing-hand-over')
  await page.getByRole('button', { name: 'Simpan' }).click()

  await expect(page.getByText('Ke Gudang jadi')).toBeVisible()
  await expectToFit(page, testInfo, 'finishing-batch')
  giveRole(subdomain, 'distribution')
  await page.goto('/')
  await page.getByText('serahan finishing belum diterima').click()
  await page
    .getByRole('list', { name: 'Serah ke gudang' })
    .getByRole('link', { name: /W-001-WLF/ })
    .click()
  await page.getByRole('link', { name: 'Terima barang' }).click()
  await page.getByRole('button', { name: 'Semua sesuai' }).click()
  await page.getByRole('main').getByRole('textbox').first().fill('9')
  await expectToFit(page, testInfo, 'finishing-receive')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByRole('list', { name: 'Kembali ke finishing' })).toContainText(
    '1 pcs',
  )
  await expectToFit(page, testInfo, 'finishing-received')

  await page.goto('/finishing/batches')
  await expectToFit(page, testInfo, 'finishing-batches')
  await page.goto('/stock/movements')
  await expect(page.getByRole('list', { name: 'Keluar masuk stok' })).toContainText('+9')
})
