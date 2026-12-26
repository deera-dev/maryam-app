import { expect, test } from '@playwright/test'
import { runSql } from '../run-sql'
import { expectHeading, expectToFit } from './accounts-helpers'
import { addBrand, signInAsAdmin } from './brand-helpers'

function addDebts(subdomain: string) {
  runSql(`
    insert into public.cash_accounts (brand_id, name, kind)
    select id, 'Rekening contoh', 'bank_account' from public.brands where subdomain = '${subdomain}';
    insert into public.suppliers (brand_id, name)
    select id, 'Toko Kain Contoh' from public.brands where subdomain = '${subdomain}';
    with bought as (
      insert into public.purchases (brand_id, kind, document_number, supplier_id, purchased_on, payment, due_date, total_price)
      select brands.id, 'fabric', note.number, suppliers.id, current_date - 40, 'credit', current_date + note.due_in, note.amount
      from public.brands
      join public.suppliers on suppliers.brand_id = brands.id
      cross join (values ('BL-CONTOH-1', -3, 4500000), ('BL-CONTOH-2', 20, 12750000)) as note (number, due_in, amount)
      where brands.subdomain = '${subdomain}'
      returning *
    )
    insert into public.payables (brand_id, supplier_id, amount, incurred_on, due_date, document_number, source_type, source_id)
    select brand_id, supplier_id, total_price, purchased_on, due_date, document_number, 'purchase', id from bought
  `)
}

test('finance pays a supplier in parts, and takes one payment back', async ({
  page,
}, testInfo) => {
  test.setTimeout(90_000)
  const subdomain = addBrand()
  addDebts(subdomain)
  await signInAsAdmin(page, subdomain, 'finance')

  await page.goto('/finance/debts')
  const debts = page.getByRole('list', { name: 'Tempo supplier' })
  await expect(debts.getByRole('listitem')).toHaveCount(2)
  await expect(page.getByText('Rp 17.250.000')).toBeVisible()
  await expectToFit(page, testInfo, 'debts')
  await page.getByRole('button', { name: 'Tabel' }).click()
  await expect(page.getByRole('table', { name: 'Tempo supplier' })).toBeVisible()
  await expectToFit(page, testInfo, 'debts-table')
  await page.getByRole('button', { name: 'Daftar' }).click()

  await debts.getByRole('link', { name: 'Bayar' }).first().click()
  await expect(page.getByLabel('Jumlah dibayar')).toHaveValue('Rp 4.500.000')
  await page.getByRole('checkbox', { name: /BL-CONTOH-2/ }).check({ force: true })
  await page.getByLabel('Jumlah dibayar').fill('6000000')
  await expect(page.getByText(/BL-CONTOH-2 sisa Rp 11.250.000/)).toBeVisible()
  await expectToFit(page, testInfo, 'debt-payment-new')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(debts.getByRole('listitem')).toHaveCount(1)
  await expect(page.getByText('Rp 11.250.000').first()).toBeVisible()

  await debts.getByRole('link', { name: /BL-CONTOH-2/ }).click()
  await expectHeading(page, 'BL-CONTOH-2')
  await expect(page.getByText('Sisa yang belum dibayar')).toBeVisible()
  await expectToFit(page, testInfo, 'purchase-with-debt')
  await page.getByRole('link', { name: /^BT-/ }).click()
  await expect(page.getByText('Sudah lunas')).toBeVisible()
  await expectToFit(page, testInfo, 'debt-payment')
  await page.getByRole('button', { name: 'Batalkan' }).click()
  const sheet = page.getByRole('dialog', { name: 'Batalkan' })
  await sheet.getByLabel('Alasan').fill('Salah tulis')
  await sheet.getByRole('button', { name: 'Batalkan' }).click()
  await expect(page.getByText(/Alasan: Salah tulis/)).toBeVisible()

  await page.goto('/finance/debts')
  await expect(debts.getByRole('listitem')).toHaveCount(2)
})
