import { expect, type Page, type TestInfo, test } from '@playwright/test'
import { runSql } from '../run-sql'
import {
  addBrand,
  addCut,
  addMaterials,
  addPassedPieces,
  addSupply,
  allow,
} from '../sample-brand'
import { expectToFit } from './accounts-helpers'
import { signInAsAdmin } from './brand-helpers'

function addComparableFabrics(subdomain: string) {
  runSql(`
    with brand as (select id from public.brands where subdomain = '${subdomain}'),
    more_colors as (
      insert into public.colors (brand_id, name)
      select brand.id, color.name
      from brand cross join unnest(array['Navy', 'Dusty pink', 'Milo', 'Sage']) as color (name)
    ), sample (code, name, short_code, unit) as (
      values ('MJF 256', 'Wolfis', 'WLF', 'yard'), ('KLT 08', 'Crinkle airflow', 'CRK', 'yard'),
        ('SNR 114', 'Satin velvet', 'STV', 'yard'), (null, 'Brukat mawar', 'BRK', 'panel')
    )
    insert into public.fabrics (brand_id, supplier_id, fabric_type_id, vendor_code, name, short_code, unit)
    select brand.id, suppliers.id, fabric_types.id, sample.code, sample.name, sample.short_code, sample.unit::public.fabric_unit
    from brand
    cross join sample
    join public.suppliers on suppliers.brand_id = brand.id
    join public.fabric_types on fabric_types.brand_id = brand.id
  `)
  runSql(`
    with brand as (select id from public.brands where subdomain = '${subdomain}'),
    colorways as (
      insert into public.fabric_colorways (brand_id, fabric_id, color_id, code)
      select brand.id, fabrics.id, colors.id, row_number() over (partition by fabrics.id order by colors.name)
      from brand
      join public.fabrics on fabrics.brand_id = brand.id
      join public.colors on colors.brand_id = brand.id
      where length(colors.name) <= length(fabrics.name) - 2
      returning id, fabric_id, brand_id, code
    ), bought as (
      insert into public.purchases
        (brand_id, kind, document_number, supplier_id, purchased_on, payment, due_date, total_price)
      select brand.id, 'fabric', 'BL-2612-' || fabrics.short_code, fabrics.supplier_id,
        '2026-12-01'::date + length(fabrics.name), 'credit', '2027-12-01', 2500000
      from brand join public.fabrics on fabrics.brand_id = brand.id
      returning id, document_number
    )
    insert into public.fabric_lots
      (brand_id, purchase_id, fabric_id, fabric_colorway_id, code, quantity, unit_price, total_price)
    select colorways.brand_id, bought.id, colorways.fabric_id, colorways.id, bought.document_number || '-' || colorways.code,
      colorways.code::integer * 24.5, 21500, colorways.code::integer * 526750
    from colorways
    join public.fabrics on fabrics.id = colorways.fabric_id
    join bought on bought.document_number = 'BL-2612-' || fabrics.short_code
  `)
}

async function expectTableToFit(page: Page, testInfo: TestInfo, name: string) {
  await expectToFit(page, testInfo, name)
  const spilling = await page
    .locator('table')
    .locator('th, td')
    .evaluateAll((cells) =>
      cells
        .filter((cell) => cell.checkVisibility() && cell.clientWidth > 1)
        .filter((cell) => cell.scrollWidth > cell.clientWidth + 1)
        .map((cell) => cell.textContent),
    )
  expect(spilling).toEqual([])
}

test('lists turn into tables that fit every screen', async ({
  page,
  isMobile,
}, testInfo) => {
  const subdomain = addBrand()
  addMaterials(subdomain)
  addComparableFabrics(subdomain)
  addSupply(subdomain)
  await signInAsAdmin(page, subdomain)
  allow(subdomain, 'view_cost')

  await page.goto('/fabrics')
  await expect(
    page.getByRole('list', { name: 'Bahan' }).getByRole('listitem'),
  ).toHaveCount(4)
  await expectToFit(page, testInfo, 'fabrics-cards')
  await page.getByRole('button', { name: 'Tabel' }).click()
  const fabrics = page.getByRole('table', { name: 'Bahan' })
  await expect(fabrics.getByRole('row')).toHaveCount(5)
  await expect(
    fabrics.getByRole('columnheader', { name: 'Harga terakhir (Rp)' }),
  ).toBeVisible()
  await expectTableToFit(page, testInfo, 'fabrics-table')
  await fabrics.getByRole('button', { name: 'Urutkan Sisa' }).click()
  await expect(
    page.getByRole('button', { name: 'Urutkan: Sisa terbanyak' }),
  ).toBeVisible()

  await page.getByRole('link', { name: 'Bahan masuk', exact: true }).click()
  await expect(page.getByRole('table', { name: 'Bahan masuk' })).toBeVisible()
  await expectTableToFit(page, testInfo, 'lots-table')

  await page.goto('/supplies')
  await expect(page.getByRole('table', { name: 'Alat' })).toBeVisible()
  await expectTableToFit(page, testInfo, 'supplies-table')
  await page.getByRole('link', { name: 'Pembelian alat' }).click()
  await expect(page.getByRole('table', { name: 'Pembelian alat' })).toBeVisible()
  await expectTableToFit(page, testInfo, 'purchases-table')
  await page.getByRole('link', { name: 'Pemakaian alat', exact: true }).click()
  await expect(page.getByText('Belum ada alat yang dicatat dipakai.')).toBeVisible()
  await expectToFit(page, testInfo, 'usages-empty')

  await page.goto('/fabrics')
  await page.evaluate(() => {
    document.documentElement.dataset.text = 'large'
  })
  await expectTableToFit(page, testInfo, 'fabrics-table-large-text')
  if (!isMobile) {
    await page.setViewportSize({ width: 1024, height: 768 })
    await expectTableToFit(page, testInfo, 'fabrics-table-1024-large-text')
  }
  await fabrics.getByRole('link', { name: 'Brukat mawar' }).click()
  await expect(
    page.getByRole('heading', { level: 1, name: 'Brukat mawar' }),
  ).toBeVisible()
  await page.getByRole('tab', { name: 'Masuk' }).click()
  const lots = page.getByRole('table', { name: 'Bahan masuk' })
  await expect(lots).toBeVisible()
  await expectTableToFit(page, testInfo, 'lots-of-fabric-table')
  await page.getByRole('searchbox').fill('navy')
  await expect(lots.getByRole('row')).toHaveCount(2)
  await page.getByRole('searchbox').fill('zzz')
  await expect(page.getByText('Tidak ada yang cocok')).toBeVisible()
})

const otherLists = [
  ['/sewing-cards', 'Kartu jahit', 'cards'],
  ['/sewing', 'Serahkan ke penjahit', 'models-to-sew'],
  ['/payroll/2026-12-26', 'Bayar upah', 'payroll'],
  ['/workers', 'Pekerja', 'workers'],
  ['/suppliers', 'Supplier', 'suppliers'],
  ['/settings/cash-accounts', 'Akun kas', 'cash-accounts'],
  ['/finishing', 'Di finishing', 'finishing'],
  ['/products/costs', 'HPP', 'costs'],
] as const

test('the other lists fit as a table too', async ({ page }, testInfo) => {
  const subdomain = addBrand()
  addCut(subdomain)
  addPassedPieces(subdomain)
  await signInAsAdmin(page, subdomain)
  allow(subdomain, 'view_cost')
  await page.goto('/workers')
  await page.getByRole('button', { name: 'Tabel' }).click()
  for (const [path, name, picture] of otherLists) {
    await page.goto(path)
    await expect(page.getByRole('table', { name })).toBeVisible()
    await expectTableToFit(page, testInfo, `${picture}-table`)
  }
})
