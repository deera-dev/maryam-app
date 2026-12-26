import { expect, test } from '@playwright/test'
import { runSql } from '../run-sql'
import { expectToFit } from './accounts-helpers'
import { addBrand, addCut, addSupply, allow, signInAsAdmin } from './brand-helpers'

test('the supplies of one code are copied to the others and saved once', async ({
  page,
}, testInfo) => {
  test.setTimeout(60_000)
  const subdomain = addBrand()
  addCut(subdomain)
  addSupply(subdomain)
  runSql(`
    with first as (
      select models.* from public.product_models as models
      join public.brands on brands.id = models.brand_id and brands.subdomain = '${subdomain}'
    ), added as (
      insert into public.product_models (
        brand_id, fiscal_period_id, cutter_id, sequence_number, main_fabric_id, short_code, code, cut_on
      )
      select brand_id, fiscal_period_id, cutter_id, more, main_fabric_id, 'WLF', 'W-00' || more || '-WLF', cut_on
      from first cross join generate_series(2, 3) as more
      returning id, brand_id
    )
    insert into public.cutting_results (brand_id, product_model_id, fabric_colorway_id, size_id, quantity)
    select added.brand_id, added.id, results.fabric_colorway_id, results.size_id, 5
    from added cross join first
    join public.cutting_results as results on results.product_model_id = first.id
  `)
  await signInAsAdmin(page, subdomain)
  allow(subdomain, 'view_cost')
  await page.goto('/supplies/use')
  await page.getByLabel('Kode model, baris 1').fill('w001')
  await page.getByRole('option', { name: /W-001-WLF/ }).click()
  await expect(page.getByLabel('Alat, baris 1')).toBeFocused()
  await page.getByLabel('Alat, baris 1').fill('benang')
  await page.getByRole('option', { name: /Benang putih/ }).click()
  await expect(page.getByLabel('Per baju, baris 1')).toBeFocused()
  await page.getByLabel('Per baju, baris 1').fill('0,5')
  await expectToFit(page, testInfo, 'supplies-first')
  await page.getByRole('button', { name: 'Samakan ke kode lain' }).click()
  const sheet = page.getByRole('dialog')
  await sheet.getByRole('button', { name: 'Centang semua' }).click()
  await expectToFit(page, testInfo, 'supplies-copy')
  await sheet.getByRole('button', { name: 'Salin ke 2 kode' }).click()
  await expect(page.getByText('3 kode', { exact: true })).toBeVisible()
  await expectToFit(page, testInfo, 'supplies-filled')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByRole('heading', { name: 'HPP' })).toBeVisible()
  await expect(page.getByRole('row', { name: /W-002-WLF/ })).toContainText('6.000')
  await expectToFit(page, testInfo, 'supplies-costs')
})
