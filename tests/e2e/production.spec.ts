import { expect, test } from '@playwright/test'
import { runSql } from '../run-sql'
import { expectToFit } from './accounts-helpers'
import {
  addBrand,
  addCut,
  addGoodsForSale,
  addPassedPieces,
  allow,
  signInAsAdmin,
} from './brand-helpers'

function addMoreCuts(subdomain: string) {
  runSql(`
    with first_cut as (
      select models.* from public.product_models as models
      join public.brands on brands.id = models.brand_id and brands.subdomain = '${subdomain}'
    ), more as (
      insert into public.product_models
        (brand_id, fiscal_period_id, cutter_id, sequence_number, main_fabric_id, short_code, code, cut_on)
      select brand_id, fiscal_period_id, cutter_id, place, main_fabric_id, 'WLF', 'W-00' || place || '-WLF', '2026-12-21'
      from first_cut cross join generate_series(2, 4) as place
      returning id, brand_id, main_fabric_id
    )
    insert into public.cutting_results (brand_id, product_model_id, fabric_colorway_id, size_id, quantity)
    select more.brand_id, more.id, colorways.id, sizes.id, 30
    from more
    join public.fabric_colorways as colorways on colorways.fabric_id = more.main_fabric_id
    join public.sizes on sizes.brand_id = more.brand_id
  `)
}

test('several codes go one stage further in one go', async ({ page }, testInfo) => {
  test.setTimeout(90_000)
  const subdomain = addBrand()
  addGoodsForSale(subdomain)
  addPassedPieces(subdomain)
  addMoreCuts(subdomain)
  await signInAsAdmin(page, subdomain)

  await page.goto('/production')
  await expect(page.getByRole('table', { name: 'Semua kode' })).toBeVisible()
  await expectToFit(page, testInfo, 'production-table-first')
  await page.getByRole('button', { name: 'Daftar', exact: true }).click()
  const codes = page.getByRole('list', { name: 'Semua kode' })
  await expect(codes.getByRole('listitem')).toHaveCount(4)
  await expect(codes).toContainText(
    '30 pcs belum ada kartu · 10 pcs di finishing · 20 pcs di gudang',
  )
  await expectToFit(page, testInfo, 'production')
  await page.getByRole('button', { name: /^Belum ada kartu/ }).click()
  await page.getByRole('button', { name: 'Pilih semua, 4 kode' }).click()
  await expect(page.getByText('390 pcs belum ada kartu')).toBeVisible()
  await expectToFit(page, testInfo, 'production-picked')
  await expect(
    page.getByRole('link', { name: 'Bikin kartu jahit', exact: true }),
  ).toHaveAttribute(
    'href',
    /^\/sewing\/cards\/new\?models=[0-9a-f-]{36}(%2C[0-9a-f-]{36}){3}$/,
  )
  await page.getByRole('button', { name: 'Tabel' }).click()
  await expectToFit(page, testInfo, 'production-table')
  await page.getByRole('button', { name: 'Daftar', exact: true }).click()

  await page.getByRole('button', { name: /^Di finishing/ }).click()
  await page.getByRole('checkbox', { name: 'Pilih W-001-WLF' }).click()
  await page.getByRole('link', { name: 'Serahkan ke gudang', exact: true }).click()
  await expect(page.getByLabel('Tempat tujuan')).toHaveValue(/.+/)
  await expect(page.getByRole('status').getByText('10 pcs')).toBeVisible()
  await expectToFit(page, testInfo, 'production-hand-over')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByText('Ke Gudang jadi')).toBeVisible()

  await page.goto('/production?status=in_warehouse')
  await page.getByRole('checkbox', { name: 'Pilih W-001-WLF' }).click()
  await page.getByRole('link', { name: 'Kirim ke toko', exact: true }).click()
  await expect(page.getByRole('status').getByText('20 pcs')).toBeVisible()
  await expectToFit(page, testInfo, 'production-send')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByText('Gudang jadi ke Toko 1')).toBeVisible()
  await page.goto('/production?status=in_transit')
  await expect(codes).toContainText('20 pcs di jalan')
})

test('one page tells the whole way of a code', async ({ page }, testInfo) => {
  const subdomain = addBrand()
  addCut(subdomain)
  addPassedPieces(subdomain)
  await signInAsAdmin(page, subdomain)
  allow(subdomain, 'view_cost')

  await page.goto('/production')
  await page.getByRole('link', { name: /W-001-WLF/ }).click()
  const stages = page.getByRole('list', { name: 'Tahap' })
  await expect(stages).toContainText('30 pcs')
  await expect(stages.getByRole('link', { name: 'Bikin kartu jahit' })).toBeVisible()
  await expectToFit(page, testInfo, 'production-code')
  await stages.getByRole('link', { name: 'Serahkan ke gudang' }).click()
  await expect(page.getByRole('status').getByText('10 pcs')).toBeVisible()
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByText('Ke Gudang jadi')).toBeVisible()
})

test('sewing opens a code without its prices', async ({ page }, testInfo) => {
  const subdomain = addBrand()
  addGoodsForSale(subdomain)
  await signInAsAdmin(page, subdomain, 'sewing')

  await page.goto('/production')
  await page.getByRole('link', { name: /W-001-WLF/ }).click()
  await expect(
    page.getByRole('link', { name: 'Bikin kartu jahit' }).first(),
  ).toBeVisible()
  await expect(page.getByText('Berikutnya: Kirim ke toko')).toBeVisible()
  await expect(page.getByText('Harga jual')).toHaveCount(0)
  await expect(page.getByRole('tab')).toHaveText(['Tahap', 'Riwayat'])
  await expectToFit(page, testInfo, 'production-code-sewing')
  await page.getByRole('tab', { name: 'Riwayat' }).click()
  await expect(page.getByText(/Harga jual/)).toHaveCount(0)
})
