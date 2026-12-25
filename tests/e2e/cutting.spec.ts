import { expect, test } from '@playwright/test'
import { expectToFit } from './accounts-helpers'
import {
  addBrand,
  addStock,
  addSupply,
  allowSeeingCosts,
  signInAsAdmin,
} from './brand-helpers'

test('an admin adds two cutters who share a first letter', async ({ page }, testInfo) => {
  await signInAsAdmin(page, addBrand())
  await page.goto('/settings/cutters')
  await expect(page.getByText('Belum ada tukang potong.')).toBeVisible()
  const cutters = page.getByRole('list', { name: 'Tukang potong' }).getByRole('listitem')
  for (const [name, initials] of [
    ['Wawan', 'W'],
    ['Wira', 'WI'],
  ] as const) {
    await page.getByRole('link', { name: 'Tambah tukang potong' }).click()
    await page.getByLabel('Nama tukang potong', { exact: true }).fill(name)
    await page.getByLabel('Inisial').focus()
    await expect(page.getByLabel('Inisial')).toHaveValue(initials)
    await expectToFit(page, testInfo, `cutter-new-${initials}`)
    await page.getByRole('button', { name: 'Simpan' }).click()
    await expect(cutters.filter({ hasText: name })).toBeVisible()
  }
  await expect(cutters).toHaveCount(2)
  await expectToFit(page, testInfo, 'cutter-list')
  await cutters.first().getByRole('link').click()
  await page.getByRole('tab', { name: 'Riwayat' }).click()
  await expect(page.getByText('Tukang potong ditambah')).toBeVisible()
  await expectToFit(page, testInfo, 'cutter-history')
})

test('an admin records a cut and its supplies, sees the cost, then voids it', async ({
  page,
}, testInfo) => {
  const subdomain = addBrand()
  test.setTimeout(60_000)
  addStock(subdomain)
  addSupply(subdomain)
  await signInAsAdmin(page, subdomain)
  allowSeeingCosts(subdomain)
  await page.goto('/cutting')
  await page.getByLabel('Tukang potong').selectOption('Wawan')
  await page.getByRole('button', { name: 'Kain yang dipotong' }).click()
  const picker = page.getByRole('dialog', { name: 'Pilih bahan' })
  await picker.getByRole('button', { name: /Wolfis/ }).click()
  await page.getByRole('textbox', { name: '1 · Hitam' }).fill('14')
  await expect(page.getByText('Diambil dari BL-1 10 yard, BL-2 4 yard')).toBeVisible()
  await page.getByLabel('Midi').fill('7')
  await page.getByLabel('Jumbo').fill('3')
  await expect(page.getByText('10 pcs')).toBeVisible()
  await expect(page.getByText('W-001-WLF')).toBeVisible()
  await expectToFit(page, testInfo, 'cutting')
  await page.getByRole('button', { name: /Pilih lot sendiri/ }).click()
  await expect(page.getByLabel(/^BL-1, masuk/)).toHaveValue('10')
  await expectToFit(page, testInfo, 'cutting-lots')
  await page.getByRole('button', { name: 'Simpan' }).click()

  await expect(page.getByRole('heading', { name: 'W-001-WLF' })).toBeVisible()
  const used = page.getByRole('list', { name: 'Kain dipakai' }).getByRole('listitem')
  await expect(used).toHaveCount(2)
  await expectToFit(page, testInfo, 'model')
  await page.getByRole('tab', { name: 'Riwayat' }).click()
  await expect(page.getByText('Potongan dicatat')).toBeVisible()
  await expectToFit(page, testInfo, 'model-history')

  await page.getByRole('tab', { name: 'Alat' }).click()
  await page
    .getByRole('tabpanel')
    .getByRole('link', { name: 'Catat pemakaian alat' })
    .click()
  await page.getByRole('button', { name: 'Alat yang dipakai' }).click()
  const supplies = page.getByRole('dialog', { name: 'Pilih alat' })
  await supplies.getByRole('button', { name: /Benang putih/ }).click()
  await page.getByRole('textbox', { name: 'Benang putih' }).fill('40')
  await expectToFit(page, testInfo, 'supply-use')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await page.getByRole('tab', { name: 'Alat' }).click()
  await expect(page.getByText('BL-3 · 40 roll · Rp 480.000')).toBeVisible()
  await expectToFit(page, testInfo, 'model-supplies')
  await page.getByRole('tab', { name: 'Modal' }).click()
  await expect(page.getByText('Rp 76.000', { exact: true })).toBeVisible()
  await expectToFit(page, testInfo, 'model-cost')

  await page.goto('/supplies')
  await page.getByRole('list', { name: 'Alat' }).getByRole('link').click()
  await expect(page.getByText('Sisa 80 roll')).toBeVisible()
  await page.getByRole('tab', { name: 'Pakai' }).click()
  await expect(page.getByRole('link', { name: /W-001-WLF/ })).toBeVisible()
  await expectToFit(page, testInfo, 'supply-usages')

  await page.goto('/models')
  const models = page
    .getByRole('list', { name: 'Model dan potongan' })
    .getByRole('listitem')
  await expect(models).toContainText(['W-001-WLF'])
  await expectToFit(page, testInfo, 'models')
  await models.getByRole('link').click()
  await page.getByRole('button', { name: 'Batalkan potongan' }).click()
  const sheet = page.getByRole('dialog', { name: 'Batalkan potongan' })
  await sheet.getByLabel('Alasan').fill('Salah catat')
  await expectToFit(page, testInfo, 'model-void')
  await sheet.getByRole('button', { name: 'Batalkan potongan' }).click()
  await expect(page.getByText(/Alasan: Salah catat/)).toBeVisible()
  await page.goto('/models')
  await expect(page.getByText('Belum ada potongan.')).toBeVisible()
})
