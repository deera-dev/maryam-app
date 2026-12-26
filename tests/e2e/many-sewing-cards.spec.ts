import { expect, type Page, test } from '@playwright/test'
import { runSql } from '../run-sql'
import { expectToFit } from './accounts-helpers'
import { addBrand, addCut, addSewer, signInAsAdmin } from './brand-helpers'

function repeatCut(subdomain: string, times: number) {
  runSql(`
    with first as (
      select models.* from public.product_models as models
      join public.brands on brands.id = models.brand_id and brands.subdomain = '${subdomain}'
    ), more as (
      insert into public.product_models (
        brand_id, fiscal_period_id, cutter_id, sequence_number, main_fabric_id, short_code, code, cut_on
      )
      select
        brand_id, fiscal_period_id, cutter_id, place, main_fabric_id, short_code,
        'W-' || lpad(place::text, 3, '0') || '-WLF', cut_on
      from first cross join generate_series(2, ${times}) as place
      returning id, brand_id
    )
    insert into public.cutting_results (brand_id, product_model_id, fabric_colorway_id, size_id, quantity)
    select more.brand_id, more.id, results.fabric_colorway_id, results.size_id, 15
    from more
    join first on first.brand_id = more.brand_id
    join public.cutting_results as results on results.product_model_id = first.id
  `)
}

const codeRow = (page: Page, code: string) =>
  page
    .getByRole('table', { name: 'Bikin kartu jahit' })
    .locator('tbody tr', { hasText: code })

test('ten codes get their cards with one save and one print', async ({
  page,
}, testInfo) => {
  const subdomain = addBrand()
  addCut(subdomain)
  repeatCut(subdomain, 10)
  addSewer(subdomain)
  await signInAsAdmin(page, subdomain)
  await page.reload()
  await page.getByRole('link', { name: '10 kode belum punya kartu' }).click()
  await expectToFit(page, testInfo, 'many-cards-new')
  await page.getByLabel('Tingkat upah semua').selectOption('M (sedang)')
  await page.getByLabel('Isi satu ikat', { exact: true }).fill('12')
  await expect(page.getByText('58 kartu')).toBeVisible()
  await expect(page.getByRole('listitem', { name: 'W-001-WLF' })).toContainText(
    '40 pcs, 4 kartu',
  )
  await expectToFit(page, testInfo, 'many-cards')

  await page.getByLabel('Isi satu ikat W-010-WLF').fill('30')
  await expect(page.getByText('54 kartu')).toBeVisible()
  await expect(page.getByText('Disimpan sebagai draf')).toBeVisible()
  await page.getByRole('link', { name: 'Atur isi tiap ikat W-001-WLF' }).click()
  await expect(page.getByLabel('Tingkat upah model ini')).toBeVisible()
  await page.goBack()
  await expect(page.getByLabel('Isi satu ikat W-010-WLF')).toHaveValue('30')

  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByRole('button', { name: 'Cetak 54 kartu' })).toBeVisible()
  await expect(page.getByRole('article')).toHaveCount(54)
  await expectToFit(page, testInfo, 'print-many-cards')

  await page.goto('/sewing')
  await expect(codeRow(page, 'W-001-WLF')).toContainText('40')
  await expectToFit(page, testInfo, 'sewing-with-button')
  await page.getByRole('link', { name: 'Kartu banyak kode' }).click()
  await expect(page.getByText('Semua potongan sudah jadi kartu.')).toBeVisible()
  await expectToFit(page, testInfo, 'many-cards-empty')
})

test('a refused code is named and nothing is saved', async ({ page }, testInfo) => {
  const subdomain = addBrand()
  addCut(subdomain)
  repeatCut(subdomain, 2)
  addSewer(subdomain)
  await signInAsAdmin(page, subdomain)
  await page.goto('/sewing/cards/new')
  await page.getByLabel('Isi satu ikat', { exact: true }).fill('12')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByText('Pilih tingkat upahnya di 2 kode.')).toBeVisible()
  await expectToFit(page, testInfo, 'many-cards-missing')
  await page.getByLabel('Tingkat upah W-001-WLF').selectOption('L')
  await page.getByLabel('Tingkat upah W-002-WLF').selectOption('M')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(
    page.getByText(/^W-001-WLF: Upah untuk tingkat ini belum diisi/),
  ).toBeVisible()
  await expectToFit(page, testInfo, 'many-cards-refused')
  await page.goto('/sewing')
  await expect(codeRow(page, 'W-002-WLF')).toContainText('60')
})
