import { expect, test } from '@playwright/test'
import { expectToFit } from './accounts-helpers'
import { addBrand, signInAsAdmin } from './brand-helpers'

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
