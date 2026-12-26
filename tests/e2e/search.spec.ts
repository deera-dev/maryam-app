import { expect, test } from '@playwright/test'
import { runSql } from '../run-sql'
import { expectHeading, expectToFit, signInAsStaff } from './accounts-helpers'

const supplier = 'Rumah Kain Contoh Pencarian'

test.beforeAll(() => {
  runSql(`
    insert into public.suppliers (brand_id, name)
    select brands.id, '${supplier}' from public.brands
    where brands.subdomain like 'contoh-%' and not exists (
      select from public.suppliers where brand_id = brands.id and name = '${supplier}'
    )
  `)
})

test('one search finds records and features from any screen', async ({
  page,
  isMobile,
}, testInfo) => {
  await signInAsStaff(page, 'owner')
  if (isMobile) await page.getByRole('link', { name: 'Cari', exact: true }).click()
  else await page.keyboard.press('Control+k')
  const field = page.getByLabel('Cari apa saja')
  await expect(field).toBeFocused()
  await expectToFit(page, testInfo, 'search-empty')

  await field.fill('contoh pencarian')
  const found = page.getByRole('list', { name: 'Supplier' }).getByRole('link')
  await expect(found).toHaveCount(1)
  await field.fill('stok')
  const features = page.getByRole('list', { name: 'Menu dan fitur' })
  await features.getByRole('button', { name: /Lihat semua/ }).click()
  await expect(features.getByRole('link', { name: 'Stok opname' }).first()).toBeVisible()
  await expectToFit(page, testInfo, 'search-features')

  await field.fill('pencarrian')
  await expect(page.getByText(/Mungkin ini maksudnya/)).toBeVisible()
  await expectToFit(page, testInfo, 'search-guess')
  await found.click()
  await expectHeading(page, supplier)
  await page.goBack()
  await expect(field).toHaveValue('pencarrian')
  await field.fill('zzqqzzqq')
  await expect(page.getByText('Tidak ada yang cocok')).toBeVisible()
  await expectToFit(page, testInfo, 'search-nothing')
})

test('staff find only what they may open', async ({ page }) => {
  await signInAsStaff(page, 'sewing')
  await page.goto('/search?q=kasbon')
  await expect(
    page.getByRole('main').getByRole('link', { name: 'Kasbon', exact: true }).last(),
  ).toBeVisible()
  await page.goto('/search?q=contoh+pencarian')
  await expect(page.getByText('Tidak ada yang cocok')).toBeVisible()
})
