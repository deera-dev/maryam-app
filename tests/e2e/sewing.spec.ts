import { expect, test } from '@playwright/test'
import { expectToFit } from './accounts-helpers'
import { addBrand, addCut, addSewer, signInAsAdmin } from './brand-helpers'

test('an admin adds a worker with an account', async ({ page }, testInfo) => {
  await signInAsAdmin(page, addBrand())
  await page.goto('/workers')
  await expect(page.getByText(/Belum ada pekerja/)).toBeVisible()
  await expectToFit(page, testInfo, 'worker-empty')
  const workers = page.getByRole('list', { name: 'Pekerja' }).getByRole('listitem')
  for (const [code, name] of [
    ['29', 'Dodi Contoh'],
    ['30', 'Dodit Contoh'],
  ] as const) {
    await page.getByRole('link', { name: 'Tambah pekerja' }).click()
    await page.getByLabel('Kode', { exact: true }).fill(code)
    await page.getByLabel('Nama pekerja').fill(name)
    await page.getByLabel('Dibayar lewat').selectOption('Dompet digital')
    await page.getByLabel('Nama bank atau dompet').fill('Dompet Contoh')
    await page.getByLabel('Nomor rekening').fill('0812 0000 0001')
    await page.getByLabel('Atas nama').fill(name)
    if (code === '30') await expect(page.getByText(/Namanya mirip Dodi/)).toBeVisible()
    await expectToFit(page, testInfo, `worker-new-${code}`)
    await page.getByRole('button', { name: 'Simpan' }).click()
    await expect(workers.filter({ hasText: name })).toBeVisible()
  }
  await expectToFit(page, testInfo, 'worker-list')
  await workers.first().getByRole('link').click()
  await expect(page.getByLabel('Nomor rekening')).toHaveValue('081200000001')
  await page.getByRole('tab', { name: 'Riwayat' }).click()
  await expect(page.getByText('Pekerja ditambah')).toBeVisible()
  await expectToFit(page, testInfo, 'worker-history')
})

test('an admin sets the sewing wages and adds a workshop', async ({ page }, testInfo) => {
  await signInAsAdmin(page, addBrand())
  await page.goto('/settings/wage-rates')
  await expect(page.getByText(/Belum ada upah/)).toBeVisible()
  await page.getByRole('tab', { name: 'Ubah' }).click()
  await page.getByLabel('S (mudah)').fill('1000')
  await page.getByLabel('M (sedang)').fill('2000')
  await page.getByLabel('L (susah)').fill('3000')
  await expectToFit(page, testInfo, 'wage-rates-form')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByText('Tersimpan')).toBeVisible()
  await page.getByRole('tab', { name: 'Daftar upah' }).click()
  await expect(page.getByText('Rp 2.000')).toBeVisible()
  await expectToFit(page, testInfo, 'wage-rates')

  await page.goto('/settings/workshops/new')
  await page.getByLabel('Kode', { exact: true }).fill('CMT 1')
  await page.getByLabel('Nama tempat jahit').fill('Tempat jahit contoh')
  await expectToFit(page, testInfo, 'workshop-new')
  await page.getByRole('button', { name: 'Simpan' }).click()
  const workshops = page.getByRole('list', { name: 'Tempat jahit luar' })
  await expect(workshops.getByRole('listitem')).toHaveCount(1)
  await expectToFit(page, testInfo, 'workshop-list')
  await workshops.getByRole('link').click()
  await page.getByRole('tab', { name: 'Harga' }).click()
  await expect(page.getByLabel('S (mudah)')).toBeVisible()
  await expectToFit(page, testInfo, 'workshop-prices')
})

test('an admin makes sewing cards, prints them and takes one back', async ({
  page,
}, testInfo) => {
  const subdomain = addBrand()
  addCut(subdomain)
  addSewer(subdomain)
  await signInAsAdmin(page, subdomain)
  await page.goto('/sewing')
  await expectToFit(page, testInfo, 'models-to-sew')
  await page.getByRole('link', { name: /W-001-WLF/ }).click()
  await page.getByRole('link', { name: 'Bikin kartu jahit' }).click()
  await page.getByLabel('Tingkat upah model ini').selectOption('M (sedang)')
  await page.getByLabel('Midi').fill('12 8')
  await expect(page.getByText('2 kartu, 20 pcs. Sisa 0 pcs.')).toBeVisible()
  await expectToFit(page, testInfo, 'issue-cards')
  await page.getByRole('button', { name: 'Simpan' }).click()

  await expect(page.getByRole('button', { name: 'Cetak 2 kartu' })).toBeVisible()
  const sheets = page.getByRole('article')
  await expect(sheets).toHaveCount(2)
  await expect(sheets.first()).toContainText('1 · Hitam 6, 2 · Putih 6')
  await expectToFit(page, testInfo, 'print-cards')
  await page.emulateMedia({ media: 'print' })
  await expect(page.getByRole('button', { name: 'Cetak 2 kartu' })).toBeHidden()
  expect(
    await sheets.first().evaluate((sheet) => sheet.scrollHeight <= sheet.clientHeight),
  ).toBe(true)
  await page.emulateMedia({ media: 'screen' })
  const number = (await sheets.first().getAttribute('aria-label')) ?? ''

  await page.goto('/sewing/scan')
  await expectToFit(page, testInfo, 'scan')
  await page.getByLabel('Nomor kartu').fill(number)
  await page.getByRole('button', { name: 'Buka kartu' }).click()
  await page.getByRole('button', { name: 'Penjahit' }).click()
  await page.getByRole('button', { name: '29 · Dodi Contoh' }).click()
  await expectToFit(page, testInfo, 'hand-in')
  await page.getByRole('button', { name: 'Catat setor' }).click()
  const handedIn = page.getByRole('list', { name: 'Setoran hari ini' })
  await expect(handedIn.getByRole('listitem')).toHaveCount(1)
  await handedIn.getByRole('link').click()
  await expect(page.getByText('Rp 2.000')).toBeVisible()
  await expectToFit(page, testInfo, 'sewing-card')
  await page.getByRole('tab', { name: 'Riwayat' }).click()
  await expect(page.getByText('Kartu dibuat')).toBeVisible()
  await expectToFit(page, testInfo, 'sewing-card-history')
  await page.goto('/sewing-cards')
  await expect(
    page.getByRole('list', { name: 'Kartu jahit' }).getByRole('listitem'),
  ).toHaveCount(2)
  await expectToFit(page, testInfo, 'sewing-cards')
})
