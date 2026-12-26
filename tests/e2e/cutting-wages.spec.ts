import { expect, type Page, test } from '@playwright/test'
import { runSql } from '../run-sql'
import { expectToFit } from './accounts-helpers'
import { addBrand, addCut, addStock, allow, signInAsAdmin } from './brand-helpers'

async function setRates(page: Page) {
  await page.goto('/settings/cutting-rates')
  await page.getByRole('tab', { name: 'Ubah' }).click()
  await page.getByLabel('2x gelaran').fill('4000')
  await page.getByLabel('3x gelaran').fill('5000')
}

test('a cut with its spreads reaches the cost, the payroll and the slip', async ({
  page,
}, testInfo) => {
  test.setTimeout(90_000)
  const subdomain = addBrand()
  addStock(subdomain)
  await signInAsAdmin(page, subdomain)
  allow(subdomain, 'view_cost')

  await setRates(page)
  await expectToFit(page, testInfo, 'cutting-rates')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByText('Tersimpan')).toBeVisible()
  await page.getByRole('tab', { name: 'Daftar upah' }).click()
  await expect(page.getByText('Rp 5.000')).toBeVisible()
  await expectToFit(page, testInfo, 'cutting-rate-days')

  await page.goto('/cutting')
  await page.getByLabel('Tukang potong').selectOption('Wawan')
  await page.getByRole('button', { name: 'Kain yang dipotong' }).click()
  await page
    .getByRole('dialog', { name: 'Pilih bahan' })
    .getByRole('button', { name: /Wolfis/ })
    .click()
  await page.getByRole('textbox', { name: '1 · Hitam' }).fill('14')
  await page.getByLabel('Midi').fill('10')
  await page.getByLabel('Jumlah gelaran').fill('2')
  await expect(page.getByText('Upah potong Rp 4.000 × 10 pcs = Rp 40.000')).toBeVisible()
  await expectToFit(page, testInfo, 'cutting-spreads')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByRole('heading', { name: 'W-001-WLF' })).toBeVisible()
  await page.getByRole('tab', { name: 'HPP' }).click()
  await expect(page.getByRole('tabpanel')).toContainText('2x gelaran')
  await expectToFit(page, testInfo, 'cutting-cost')

  await page.goto('/payroll')
  await expect(page.getByText('Total untuk 1 pekerja')).toBeVisible()
  await expectToFit(page, testInfo, 'cutting-payroll')
  await page.getByRole('link', { name: /Wawan/ }).click()
  await expect(page.getByText('Rp 40.000').first()).toBeVisible()
  await expectToFit(page, testInfo, 'cutting-payroll-line')
  await page.goto('/payroll')
  await page.getByRole('button', { name: 'Kunci upah minggu ini' }).click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /^Kunci/ })
    .click()
  await expect(page.getByRole('dialog')).toBeHidden()
  const payday = await page
    .getByRole('link', { name: /Wawan/ })
    .getAttribute('href')
    .then((href) => href?.split('/')[2])
  await page.goto(`/print/payroll/${payday}/slips`)
  await expect(page.getByRole('article').first()).toContainText(
    'W-001-WLF, 2x gelaran, 10 pcs × 4.000',
  )
  await expectToFit(page, testInfo, 'cutting-slip')
})

test('the spreads of old cuts are filled in together', async ({ page }, testInfo) => {
  test.setTimeout(60_000)
  const subdomain = addBrand()
  addCut(subdomain)
  runSql(`
    with first as (
      select models.* from public.product_models as models
      join public.brands on brands.id = models.brand_id and brands.subdomain = '${subdomain}'
    ), added as (
      insert into public.product_models (
        brand_id, fiscal_period_id, cutter_id, sequence_number, main_fabric_id, short_code, code, cut_on
      )
      select brand_id, fiscal_period_id, cutter_id, more, main_fabric_id, 'WLF', 'W-00' || more || '-WLF', cut_on
      from first cross join generate_series(2, 6) as more
      returning id, brand_id
    )
    insert into public.cutting_results (brand_id, product_model_id, fabric_colorway_id, size_id, quantity)
    select added.brand_id, added.id, results.fabric_colorway_id, results.size_id, 10
    from added cross join first
    join public.cutting_results as results on results.product_model_id = first.id
  `)
  await signInAsAdmin(page, subdomain)
  await page.goto('/cutting/spreads')
  await page.getByLabel(/^Jumlah gelaran.*baris 1$/).fill('2')
  await page.getByLabel(/^Jumlah gelaran.*baris 2$/).fill('3')
  await expect(page.getByText('2 kode terisi')).toBeVisible()
  await expectToFit(page, testInfo, 'fill-spreads')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByLabel(/^Jumlah gelaran.*baris 6$/)).toBeHidden()
  await expect(page.getByLabel('Kode model, baris 1')).toHaveValue('W-003-WLF')
})
