import { expect, test } from '@playwright/test'
import { expectToFit } from './accounts-helpers'
import {
  addBrand,
  addCut,
  addFinishingTasks,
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

test('finishing work is written down once and ends up in the wages', async ({
  page,
}, testInfo) => {
  test.setTimeout(60_000)
  const subdomain = addBrand()
  addCut(subdomain)
  addPassedPieces(subdomain)
  addFinishingTasks(subdomain)
  await signInAsAdmin(page, subdomain)

  await page.goto('/finishing')
  const goods = page.getByRole('list', { name: 'Di finishing' })
  await expect(goods).toContainText('10 pcs di finishing')
  await expectToFit(page, testInfo, 'finishing-models')
  await goods.getByRole('link', { name: /W-001-WLF/ }).click()
  await page.getByRole('link', { name: 'Catat pekerjaan' }).last().click()
  await page.getByLabel('Semua dikerjakan oleh').selectOption('30 · Rina Contoh')
  await page.getByRole('group', { name: 'Setrika' }).getByLabel('Pcs').fill('8')
  await expectToFit(page, testInfo, 'finishing-record-work')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByText('8 dari 10')).toBeVisible()
  await expect(page.getByText('10 dari 10')).toBeVisible()
  await expectToFit(page, testInfo, 'finishing-model')

  await page.getByRole('link', { name: 'Catat barang rusak' }).click()
  await page.getByLabel('Warna dan ukuran').selectOption({ index: 1 })
  await page.getByLabel('Penyebab').selectOption('Jahitan miring')
  await expect(page.getByLabel('Kartu jahit')).toHaveValue(/.+/)
  await expectToFit(page, testInfo, 'finishing-record-defects')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await page.getByRole('tab', { name: 'Rusak' }).click()
  await expect(page.getByText('Di penjahit')).toBeVisible()
  await expectToFit(page, testInfo, 'finishing-model-defects')
  await page.getByRole('button', { name: 'Sudah kembali' }).click()
  await expect(page.getByText(/^Kembali|· Kembali/)).toBeVisible()

  await page.goto('/finishing/defects')
  await expect(page.getByText('Sudah kembali')).toBeVisible()
  await expectToFit(page, testInfo, 'finishing-defects')
  await page.goto('/finishing/work')
  await expect(page.getByText('30 · Rina Contoh · 8 pcs')).toBeVisible()
  await expectToFit(page, testInfo, 'finishing-work')
  await page.getByRole('button', { name: 'Tabel' }).click()
  const work = page.getByRole('table', { name: 'Hasil kerja' }).getByRole('row')
  const mostRecent = work.filter({ hasText: 'Setrika' })
  await mostRecent.getByRole('button', { name: /Batalkan/ }).click({ trial: true })
  await page.getByRole('button', { name: 'Daftar', exact: true }).click()
  await page.goto('/finishing/workers')
  await expect(page.getByText(/Rp\s9\.000/)).toBeVisible()
  await expectToFit(page, testInfo, 'finishing-workers')
  await page.goto('/payroll')
  await expect(page.getByText('30 · Rina Contoh')).toBeVisible()
  await expect(page.getByText(/9\.000/).first()).toBeVisible()
})
