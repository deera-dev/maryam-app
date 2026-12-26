import { expect, test } from '@playwright/test'
import { expectToFit } from './accounts-helpers'
import { addBrand, addWaitingBatch, signInAsAdmin } from './brand-helpers'

test('ten codes are received and sent on in four presses', async ({ page }, testInfo) => {
  test.setTimeout(60_000)
  const subdomain = addBrand()
  addWaitingBatch(subdomain, 10)
  await signInAsAdmin(page, subdomain, 'distribution')
  await page.goto('/')

  await page.getByRole('link', { name: '1 serahan ke gudang belum diterima' }).click()
  await expect(page.getByRole('button', { name: /^W-010-WLF/ })).toBeVisible()
  await expectToFit(page, testInfo, 'receive-ten-codes')
  await page.getByRole('button', { name: 'Semua sesuai' }).click()

  await expect(page.getByRole('link', { name: 'Kirim ke toko' })).toBeVisible()
  await expectToFit(page, testInfo, 'received-batch')
  await page.getByRole('link', { name: 'Kirim ke toko' }).click()

  await expect(page.getByLabel('Dari', { exact: true })).toHaveValue(/.+/)
  await expect(page.getByLabel('Ke', { exact: true })).toHaveValue(/.+/)
  await expect(page.getByRole('button', { name: /^W-010-WLF.*40$/ })).toBeVisible()
  await expectToFit(page, testInfo, 'send-ten-codes')
  await page.getByLabel(/^Catatan/).fill('Titip')
  await expect(page.getByText('Disimpan sebagai draf')).toBeVisible()
  await page.goto('/deliveries/new')
  await expect(page.getByLabel(/^Catatan/)).toHaveValue('')
  await page.goto('/account/drafts')
  await page
    .getByRole('list', { name: 'Draf' })
    .getByRole('link', { name: /^Kirim barang/ })
    .click()
  await expect(page.getByLabel(/^Catatan/)).toHaveValue('Titip')
  await expect(page.getByRole('button', { name: /^W-010-WLF.*40$/ })).toBeVisible()
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByText('Gudang jadi ke Toko 1')).toBeVisible()
  await expect(page.getByText('400 pcs')).toBeVisible()
})

test('one differing size is changed without deleting the old number', async ({
  page,
}, testInfo) => {
  test.setTimeout(60_000)
  const subdomain = addBrand()
  addWaitingBatch(subdomain, 3)
  await signInAsAdmin(page, subdomain, 'distribution')
  await page.goto('/finishing/batches')
  await expectToFit(page, testInfo, 'waiting-batches')
  await page.getByRole('link', { name: 'Terima SF-2612-9001' }).click()
  const code = page.getByRole('button', { name: /^W-002-WLF/ })
  await code.click()
  const black = page.getByRole('group', { name: '1 · Hitam' })
  await black.getByLabel('Midi').click()
  await page.keyboard.type('8')
  await expect(black.getByLabel('Midi')).toHaveValue('8')
  await expect(code).toContainText('1 beda')
  await expectToFit(page, testInfo, 'receive-one-differing')
  await page.getByRole('button', { name: 'Terima, 1 beda' }).click()
  await expect(
    page.getByRole('table', { name: 'Kembali ke finishing' }).getByRole('cell'),
  ).toHaveText([/Hitam|Putih/, 'Midi', '2'])
  await page.goBack()
  await expect(
    page.locator('tbody tr').getByText('Diterima', { exact: true }),
  ).toBeVisible()
  await expect(page.getByRole('link', { name: /^Terima SF/ })).toHaveCount(0)
})
