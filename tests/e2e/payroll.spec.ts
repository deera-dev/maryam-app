import { expect, type Page, test } from '@playwright/test'
import { expectToFit } from './accounts-helpers'
import {
  addBrand,
  addCut,
  addHandedInCard,
  addSewer,
  signInAsAdmin,
} from './brand-helpers'

async function expectSheetToFit(page: Page) {
  const sheet = page.getByRole('article').first()
  await expect(sheet).toContainText('Dodi Contoh')
  expect(
    await sheet.evaluate(
      ({ scrollHeight, clientHeight, scrollWidth, clientWidth }) =>
        scrollHeight <= clientHeight && scrollWidth <= clientWidth,
    ),
  ).toBe(true)
}

test('an admin locks and pays the wages of the week', async ({ page }, testInfo) => {
  test.setTimeout(90_000)
  const subdomain = addBrand()
  addCut(subdomain)
  addSewer(subdomain)
  addHandedInCard(subdomain)
  await signInAsAdmin(page, subdomain)

  await page.goto('/cash-advances/new')
  await page.getByRole('button', { name: 'Pekerja' }).click()
  await page.getByRole('button', { name: '29 · Dodi Contoh' }).click()
  await page.getByLabel('Jumlah').fill('5000')
  await expectToFit(page, testInfo, 'cash-advance-new')
  await page.getByRole('button', { name: 'Simpan' }).click()
  const advances = page.getByRole('table', { name: 'Kasbon' })
  await expect(advances.locator('tbody tr')).toHaveCount(1)
  await expectToFit(page, testInfo, 'cash-advances')
  await advances.getByRole('link').click()
  await expect(page.getByText('+ Rp 5.000')).toBeVisible()
  await expectToFit(page, testInfo, 'cash-advance-book')

  await page.goto('/pay-adjustments/new')
  await page.getByRole('button', { name: 'Pekerja' }).click()
  await page.getByRole('button', { name: '29 · Dodi Contoh' }).click()
  await page.getByLabel('Jenis tambahan').selectOption('Bonus')
  await page.getByLabel('Jumlah').fill('1000')
  await page.getByLabel('Alasan').fill('Bonus contoh')
  await expectToFit(page, testInfo, 'pay-adjustment-new')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByRole('table', { name: 'Bonus dan denda' })).toContainText(
    'Bonus contoh',
  )
  await expectToFit(page, testInfo, 'pay-adjustments')

  await page.goto('/payroll')
  await expect(page.getByText('Total untuk 1 pekerja')).toBeVisible()
  await expectToFit(page, testInfo, 'payroll')
  await page.getByRole('button', { name: 'Potong kasbon 1 pekerja' }).click()
  const repayments = page.getByRole('dialog', { name: 'Potong kasbon' })
  await repayments.getByLabel('29 · Dodi Contoh').fill('1000')
  await expectToFit(page, testInfo, 'payroll-repayments')
  await repayments.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByText('Potongan kasbon disimpan')).toBeVisible()
  await page.getByRole('link', { name: /29 · Dodi Contoh/ }).click()
  await page.getByLabel('Potong kasbon').fill('2000')
  await page.getByRole('button', { name: 'Simpan potongan kasbon' }).click()
  await expect(page.getByText('Rp 28.000')).toBeVisible()
  await expectToFit(page, testInfo, 'payroll-line')
  await page.getByRole('button', { name: 'Pindah minggu upah' }).click()
  const move = page.getByRole('dialog')
  await move.getByText('Centang semua').click()
  await expectToFit(page, testInfo, 'payroll-move')
  await move.getByRole('button', { name: /^Pindah ke Sabtu/ }).click()
  await expect(page.getByText(/kartu pindah ke Sabtu/)).toBeVisible()
  await expect(move).toBeHidden()
  await page.goto('/payroll')
  await expectToFit(page, testInfo, 'payroll-moved')
  await page.getByRole('link', { name: /^Buka Sabtu/ }).click()
  await page.getByRole('link', { name: /29 · Dodi Contoh/ }).click()
  await page.getByRole('button', { name: 'Pindah minggu upah' }).click()
  await move.getByText('Centang semua').click()
  await move
    .getByRole('button', { name: /^Pindah ke Sabtu/ })
    .last()
    .click()
  await expect(page.getByText(/kartu pindah ke Sabtu/)).toBeVisible()
  await expect(move).toBeHidden()
  await page.goto('/payroll')
  await page.getByRole('button', { name: 'Kunci upah minggu ini' }).click()
  const lock = page.getByRole('dialog')
  await expectToFit(page, testInfo, 'payroll-lock')
  await lock.getByRole('button', { name: 'Kunci upah minggu ini' }).click()
  await expect(page.getByText('Belum dibayar')).toBeVisible()
  await page.getByRole('link', { name: /29 · Dodi Contoh/ }).click()
  await expect(page.getByText(/^NT-/)).toBeVisible()
  await expectToFit(page, testInfo, 'wage-slip')
  await page.getByRole('button', { name: 'Tandai sudah dibayar' }).click()
  await expectToFit(page, testInfo, 'wage-pay')
  await page.getByRole('dialog').getByRole('button', { name: 'Sudah dibayar' }).click()
  await expect(page.getByText(/^Dibayar .* dari Rekening contoh/)).toBeVisible()
  await expectToFit(page, testInfo, 'wage-slip-paid')

  await page.goto('/payroll')
  for (const [link, shot] of [
    ['Rekap setoran', 'print-recap'],
    ['Nota upah', 'print-slips'],
    ['Buku pekerja', 'print-books'],
  ] as const) {
    await page.getByRole('link', { name: link }).click()
    await expectSheetToFit(page)
    await expectToFit(page, testInfo, shot)
    await page.goBack()
  }
  await page.goto('/sewing')
  await page.getByRole('link', { name: /W-001-WLF/ }).click()
  await page.getByRole('link', { name: 'Cetak THP' }).click()
  await expectSheetToFit(page)
  await expectToFit(page, testInfo, 'print-receipt')
})

test('a wage that was typed wrong is settled on the next slip', async ({
  page,
}, testInfo) => {
  test.setTimeout(60_000)
  const subdomain = addBrand()
  addCut(subdomain)
  addSewer(subdomain)
  addHandedInCard(subdomain)
  await signInAsAdmin(page, subdomain)
  await page.goto('/payroll')
  await page.getByRole('button', { name: 'Kunci upah minggu ini' }).click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /^Kunci/ })
    .click()
  await expect(page.getByRole('dialog')).toBeHidden()

  await page.goto('/settings/wage-rates')
  await expect(page.getByRole('button', { name: 'Betulkan' })).toBeVisible()
  await expectToFit(page, testInfo, 'wage-rate-days')
  await page.getByRole('button', { name: 'Betulkan' }).click()
  const correction = page.getByRole('dialog', { name: 'Betulkan upah' })
  for (const level of ['S (mudah)', 'M (sedang)', 'L (susah)']) {
    const wage = correction.getByLabel(level)
    const typed = Number((await wage.inputValue()).replace(/\D/g, ''))
    await wage.fill(String(typed + 500))
  }
  await correction.getByLabel('Alasan').fill('Salah ketik')
  await expectToFit(page, testInfo, 'correct-wage-rates')
  await correction.getByRole('button', { name: 'Simpan' }).click()
  await expect(correction).toBeHidden()

  await page.goto('/payroll')
  const open = page.getByRole('link', { name: /Dodi Contoh/ })
  await expect(open).toHaveCount(2)
  await expectToFit(page, testInfo, 'payroll-with-correction')
  await open.first().click()
  await expect(page.getByText(/Koreksi upah/).first()).toBeVisible()
  await expectToFit(page, testInfo, 'wage-correction')
})
