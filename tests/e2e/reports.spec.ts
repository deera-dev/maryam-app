import { expect, test } from '@playwright/test'
import { runSql } from '../run-sql'
import { expectHeading, expectToFit } from './accounts-helpers'
import {
  addBrand,
  addCut,
  addPassedPieces,
  addStore,
  allow,
  signInAsAdmin,
} from './brand-helpers'

function sellTwoPieces(subdomain: string) {
  runSql(`
    with place as (
      select locations.id, locations.brand_id, accounts.id as cash_account_id
      from public.locations
      join public.brands on brands.id = locations.brand_id and brands.subdomain = '${subdomain}'
      join public.cash_accounts as accounts on accounts.location_id = locations.id
    ), sold as (
      insert into public.sales
        (brand_id, location_id, document_number, payment_method, cash_account_id, subtotal, discount, cash_received)
      select brand_id, id, 'ST-2612-0001', 'cash', cash_account_id, 500000, 50000, 450000 from place
      returning id, brand_id
    )
    insert into public.sale_items 
      (brand_id, sale_id, line_number, unit, product_item_id, quantity, price)
    select sold.brand_id, sold.id, 1, 'single_piece', items.id, 2, 250000
    from sold
    join public.product_items as items on items.brand_id = sold.brand_id
    join public.sizes on sizes.id = items.size_id and sizes.name = 'Midi'
    limit 1
  `)
}

const rupiah = (amount: string) => new RegExp(`Rp.${amount.replaceAll('.', '\\.')}$`)

test('finance follows a sales number to its receipt and downloads the report', async ({
  page,
}, testInfo) => {
  test.setTimeout(90_000)
  const subdomain = addBrand()
  addStore(subdomain)
  sellTwoPieces(subdomain)
  await signInAsAdmin(page, subdomain, 'finance')
  allow(subdomain, 'view_cost')

  await page.goto('/reports/sales')
  await expectHeading(page, 'Laporan penjualan')
  await expect(page.getByText(rupiah('450.000')).first()).toBeVisible()
  await expectToFit(page, testInfo, 'report-sales')

  await page.getByRole('button', { name: /^Filter/ }).click()
  const filter = page.getByRole('dialog', { name: 'Filter' })
  await filter.getByText('Toko 1').click()
  await filter.getByLabel('Dari tanggal').fill('2026-12-05')
  await filter.getByRole('button', { name: 'Tampilkan' }).click()
  await expect(filter).toBeHidden()
  await expect(page).toHaveURL(/place=/)
  await expect(page).toHaveURL(/period=2026-12-05/)

  await page.getByRole('button', { name: 'Unduh', exact: true }).click()
  await expectToFit(page, testInfo, 'report-download')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Excel' }).click()
  expect((await download).suggestedFilename()).toMatch(/\.xlsx$/)

  await page.getByLabel('Dihitung per').selectOption('Nota')
  await page.getByRole('link', { name: /ST-2612-0001/ }).click()
  await expectHeading(page, 'ST-2612-0001')
})

test('profit waits for permission, and stock counts what the store holds', async ({
  page,
}, testInfo) => {
  test.setTimeout(90_000)
  const subdomain = addBrand()
  addStore(subdomain)
  sellTwoPieces(subdomain)
  await signInAsAdmin(page, subdomain, 'finance')

  await page.goto('/reports/profit')
  await expect(page.getByText(/^Belum ada izin untuk ini/)).toBeVisible()
  allow(subdomain, 'view_cost')
  await page.reload()
  await expect(page.getByText(/^HPP 2.pcs yang terjual belum lengkap/)).toBeVisible()
  await page.getByLabel('Dihitung per').selectOption('Kode')
  await expect(page.getByRole('link', { name: /W-001-WLF/ })).toBeVisible()
  await expectToFit(page, testInfo, 'report-profit')

  await page.getByRole('link', { name: 'Stok', exact: true }).click()
  await expectHeading(page, 'Laporan stok')
  await expect(page.getByText(/^24.pcs$/).first()).toBeVisible()
  await expectToFit(page, testInfo, 'report-stock')
})

test('finance sees where the work and the money are', async ({ page }, testInfo) => {
  test.setTimeout(90_000)
  const subdomain = addBrand()
  addCut(subdomain)
  addPassedPieces(subdomain)
  await signInAsAdmin(page, subdomain, 'finance')

  await page.goto('/finance/entries/new')
  await page.getByLabel('Jumlah').fill('750000')
  await page.getByLabel('Untuk apa').selectOption('Listrik dan air')
  await page.getByLabel('Dibayar dari').selectOption('Rekening contoh')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(
    page.getByRole('table', { name: 'Uang masuk keluar', exact: true }),
  ).toBeVisible()

  await page.goto('/reports/production')
  await expect(page.getByRole('row', { name: /^Di finishing/ })).toContainText('10')
  await expectToFit(page, testInfo, 'report-production')
  await page.getByRole('link', { name: /^Di finishing/ }).click()
  await expect(page.getByRole('link', { name: /W-001-WLF/ })).toBeVisible()
  await expectToFit(page, testInfo, 'report-production-models')

  await page.goto('/reports/wages')
  await expectHeading(page, 'Laporan upah')
  await expectToFit(page, testInfo, 'report-wages')

  await page.goto('/reports/cash')
  await page.getByRole('link', { name: /^Listrik dan air/ }).click()
  await expectToFit(page, testInfo, 'report-cash')
  await page.getByRole('link', { name: /^KU-/ }).click()
  await expect(page.getByText(/^KU-/).first()).toBeVisible()
  await expect(page).toHaveURL(/finance\/entries/)
})

test('materials and rejects open to their models, and an owner has key numbers', async ({
  page,
}, testInfo) => {
  test.setTimeout(90_000)
  const subdomain = addBrand()
  addCut(subdomain)
  addPassedPieces(subdomain)
  const username = await signInAsAdmin(page, subdomain)
  allow(subdomain, 'view_cost')
  runSql(`
    insert into public.fabric_usages (brand_id, product_model_id, fabric_lot_id, quantity)
    select models.brand_id, models.id, lots.id, 5
    from public.product_models as models
    join public.brands on brands.id = models.brand_id and brands.subdomain = '${subdomain}'
    join public.fabric_lots as lots on lots.brand_id = models.brand_id
    limit 1;
    insert into public.finishing_defects (brand_id, product_item_id, outcome, reject_reason_id, quantity, found_on)
    select items.brand_id, items.id, 'rejected', reasons.id, 1, '2026-12-23'
    from public.product_items as items
    join public.brands on brands.id = items.brand_id and brands.subdomain = '${subdomain}'
    join public.reject_reasons as reasons on reasons.brand_id = items.brand_id
    limit 1
  `)

  await page.goto('/reports/materials?period=all')
  await expect(page.getByRole('row', { name: /^Wolfis/ })).toContainText('100.000')
  await expectToFit(page, testInfo, 'report-materials')

  await page.goto('/reports/rejects?by=reason&period=all')
  await page.getByRole('link', { name: /^Jahitan miring/ }).click()
  await expectToFit(page, testInfo, 'report-rejects')
  await page.getByRole('link', { name: /W-001-WLF/ }).click()
  await expect(page).toHaveURL(/finishing\//)

  runSql(`
    insert into public.company_owners (company_id, staff_id)
    select company_id, id from public.staff where username = '${username}'
  `)
  await page.goto('/')
  await expect(page.getByRole('link', { name: /^Total kas -?Rp/ })).toBeVisible()
  await expectToFit(page, testInfo, 'home-key-numbers')
  await page.getByRole('link', { name: /^Alat menipis/ }).click()
  await expect(page.getByRole('button', { name: /^Hapus filter Menipis/ })).toBeVisible()
})
