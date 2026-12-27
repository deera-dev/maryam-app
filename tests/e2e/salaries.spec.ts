import { expect, test } from '@playwright/test'
import { runSql } from '../run-sql'
import { expectToFit } from './accounts-helpers'
import { addBrand, addMaterials, signInAsAdmin } from './brand-helpers'

function addColleagueAndAllowSalaries(subdomain: string) {
  runSql(`
    insert into public.staff_permissions (company_id, staff_id, brand_id, permission)
    select company_id, staff_id, brand_id, 'view_salary' from public.staff_brand_roles
    where brand_id = (select id from public.brands where subdomain = '${subdomain}');
    with newcomer as (
      insert into public.staff (company_id, username, full_name, status)
      select company_id, 'rina.${subdomain}', 'Rina Contoh Nama Panjang Sekali', 'active'
      from public.brands where subdomain = '${subdomain}'
      returning id, company_id
    )
    insert into public.staff_brand_roles (company_id, staff_id, brand_id, role)
    select newcomer.company_id, newcomer.id, brands.id, 'cashier'
    from newcomer, public.brands where subdomain = '${subdomain}'
  `)
}

test('a salary goes from its parts to a printed slip', async ({ page }, testInfo) => {
  test.setTimeout(90_000)
  const subdomain = addBrand()
  addMaterials(subdomain)
  await signInAsAdmin(page, subdomain)
  await page.goto('/salaries')
  await expect(page.getByText('Belum ada izin lihat gaji.')).toBeVisible()
  addColleagueAndAllowSalaries(subdomain)

  await page.goto('/salaries')
  await expectToFit(page, testInfo, 'salaries-unset')
  await page.getByRole('link', { name: /Rina Contoh/ }).click()
  await page.getByRole('link', { name: 'Atur gaji' }).click()
  await page.getByLabel('Gaji pokok').fill('3000000')
  await page.getByRole('button', { name: 'Tambah tunjangan' }).click()
  const allowances = page.getByRole('group', { name: 'Tunjangan' })
  await allowances.getByLabel('Nama').fill('Uang makan')
  await allowances.getByLabel('Jumlah').fill('500000')
  await page.getByRole('button', { name: 'Tambah potongan' }).click()
  const deductions = page.getByRole('group', { name: 'Potongan tetap' })
  await deductions.getByLabel('Nama').fill('Iuran')
  await deductions.getByLabel('Jumlah').fill('50000')
  await expect(page.getByText('Rp 3.450.000 per bulan')).toBeVisible()
  await expectToFit(page, testInfo, 'salary-parts')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByText('Uang makan')).toBeVisible()
  await expectToFit(page, testInfo, 'staff-salary')

  await page.getByRole('link', { name: 'Catat bonus atau denda staf' }).click()
  await page.getByLabel('Jenis tambahan').selectOption('Lembur')
  await page.getByLabel('Jumlah').fill('100000')
  await page.getByLabel('Alasan').fill('Lembur contoh')
  await expectToFit(page, testInfo, 'salary-adjustment-new')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByText('Lembur contoh')).toBeVisible()
  await expectToFit(page, testInfo, 'salary-adjustments')

  await page.goto('/staff-advances/new')
  await page.getByRole('button', { name: 'Staf' }).last().click()
  await page.getByRole('button', { name: /Rina Contoh/ }).click()
  await page.getByLabel('Jumlah').fill('300000')
  await expectToFit(page, testInfo, 'staff-advance-new')
  await page.getByRole('button', { name: 'Simpan' }).click()
  const advances = page.getByRole('table', { name: 'Kasbon staf' })
  await expect(advances.locator('tbody tr')).toHaveCount(1)
  await expectToFit(page, testInfo, 'staff-advances')
  await advances.getByRole('link').click()
  await expect(page.getByText('+ Rp 300.000')).toBeVisible()
  await expectToFit(page, testInfo, 'staff-advance-book')

  await page.goto('/salaries')
  await expect(page.getByText('Total gaji 1 staf')).toBeVisible()
  await expectToFit(page, testInfo, 'salaries')
  await page.getByRole('button', { name: 'Bayar gaji' }).click()
  const pay = page.getByRole('dialog')
  await pay.getByLabel(/^Potong kasbon/).fill('100000')
  await expect(pay.getByRole('status')).toHaveText('Total Rp 3.450.000')
  await expectToFit(page, testInfo, 'salaries-pay')
  await pay.getByRole('button', { name: 'Bayar gaji' }).click()
  await expect(page.getByText('Gaji dicatat sudah dibayar')).toBeVisible()
  await expectToFit(page, testInfo, 'salaries-paid')

  await page.getByRole('link', { name: /Rina Contoh/ }).click()
  await page.getByRole('link', { name: 'Buka slip' }).click()
  await expect(page.getByText(/^Dibayar .* dari Rekening contoh/)).toBeVisible()
  await expectToFit(page, testInfo, 'salary-slip')
  await page.getByRole('link', { name: 'Cetak slip' }).click()
  const sheet = page.getByRole('article').first()
  await expect(sheet).toContainText('Rina Contoh')
  const slip = sheet.getByRole('region')
  expect(
    await slip.evaluate(({ scrollHeight, clientHeight }) => scrollHeight <= clientHeight),
  ).toBe(true)
  await expectToFit(page, testInfo, 'print-salary-slip')
})
