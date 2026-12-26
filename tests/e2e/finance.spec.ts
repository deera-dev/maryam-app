import { expect, type Page, test } from '@playwright/test'
import { runSql } from '../run-sql'
import { expectHeading, expectToFit } from './accounts-helpers'
import { addBrand, signInAsAdmin } from './brand-helpers'

function addAccounts(subdomain: string) {
  runSql(`
    insert into public.cash_accounts (brand_id, name, kind)
    select brands.id, account.name, account.kind::public.cash_account_kind
    from public.brands
    cross join (values ('Laci toko contoh', 'cash_drawer'), ('Rekening contoh', 'bank_account')) as account (name, kind)
    where brands.subdomain = '${subdomain}'
  `)
}

const save = (page: Page) => page.getByRole('button', { name: 'Simpan' }).click()

async function openAccounts(page: Page) {
  const subdomain = addBrand()
  addAccounts(subdomain)
  await signInAsAdmin(page, subdomain, 'finance')
}

async function recordElectricity(page: Page) {
  await page.goto('/finance/entries/new')
  await page.getByLabel('Jumlah').fill('750000')
  await page.getByLabel('Untuk apa').selectOption('Listrik dan air')
  await page.getByLabel('Dibayar dari').selectOption('Rekening contoh')
  await page.getByLabel('Catatan').fill('Token listrik bulan ini')
}

const cashRows = (page: Page) =>
  page.getByRole('list', { name: 'Kas', exact: true }).getByRole('listitem')

test('finance opens the accounts and records money by hand', async ({
  page,
}, testInfo) => {
  test.setTimeout(90_000)
  await openAccounts(page)
  await expectToFit(page, testInfo, 'home-finance')

  await page.goto('/finance')
  await page.getByRole('link', { name: 'Isi saldo awal' }).click()
  await page.getByLabel('Rekening contoh').fill('125000000')
  await page.getByLabel('Laci toko contoh').fill('1500000')
  await expect(page.getByText('Rp 126.500.000')).toBeVisible()
  await expectToFit(page, testInfo, 'cash-opening')
  await save(page)
  await expectHeading(page, 'Kas')
  await expect(page.getByText('Rp 126.500.000')).toBeVisible()

  await recordElectricity(page)
  await expectToFit(page, testInfo, 'cash-entry-new')
  await save(page)
  await expect(page.getByText('- Rp 750.000')).toBeVisible()

  await page.goto('/finance/transfers/new')
  await page.getByLabel('Dari akun').selectOption('Rekening contoh')
  await page.getByLabel('Ke akun').selectOption('Laci toko contoh')
  await page.getByLabel('Jumlah').fill('2000000')
  await page.getByLabel(/^Biaya admin/).fill('6500')
  await expect(page.getByText(/Rekening contoh jadi Rp 122.243.500/)).toBeVisible()
  await expectToFit(page, testInfo, 'cash-transfer-new')
  await save(page)
  await expect(page.getByRole('list', { name: 'Pindah dana' })).toBeVisible()
  await expectToFit(page, testInfo, 'cash-transfers')

  await page.goto('/finance')
  await expect(cashRows(page)).toHaveCount(6)
  await expectToFit(page, testInfo, 'cash')
  await page.getByRole('button', { name: 'Tabel' }).click()
  await expect(page.getByRole('table', { name: 'Kas' })).toBeVisible()
  await expectToFit(page, testInfo, 'cash-table')

  await page.getByRole('link', { name: /^Rekening contoh/ }).click()
  await expect(page.getByText('Rp 122.243.500').first()).toBeVisible()
  await expectToFit(page, testInfo, 'cash-account')
})

test('finance reads the balances and voids an entry', async ({ page }, testInfo) => {
  test.setTimeout(60_000)
  await openAccounts(page)
  await recordElectricity(page)
  await save(page)
  await expect(cashRows(page)).toHaveCount(1)

  await page.goto('/finance/balances')
  await expect(page.getByText('-Rp 750.000').first()).toBeVisible()
  await expectToFit(page, testInfo, 'cash-balances-day')
  await page.getByRole('link', { name: 'Bulanan' }).click()
  await expect(page.getByRole('list', { name: 'Per hari' })).toBeVisible()
  await expectToFit(page, testInfo, 'cash-balances-month')
  await page.getByRole('link', { name: /^Listrik dan air/ }).click()
  await expect(cashRows(page)).toHaveCount(1)

  await cashRows(page).getByRole('link').click()
  await expect(page.getByText('Token listrik bulan ini')).toBeVisible()
  await expectToFit(page, testInfo, 'cash-entry')
  await page.getByRole('button', { name: 'Batalkan' }).click()
  const sheet = page.getByRole('dialog', { name: 'Batalkan' })
  await sheet.getByLabel('Alasan').fill('Salah tulis')
  await sheet.getByRole('button', { name: 'Batalkan' }).click()
  await expect(page.getByText(/Alasan: Salah tulis/)).toBeVisible()
  await page.goto('/finance')
  await expect(cashRows(page)).toHaveCount(2)

  await page.goto('/finance/categories/new')
  await page.getByLabel('Nama kategori').fill('Parkir')
  await expectToFit(page, testInfo, 'cash-category-new')
  await save(page)
  await expect(page.getByRole('link', { name: /^Parkir/ })).toBeVisible()
  await expectToFit(page, testInfo, 'cash-categories')
})

test('an admin is kept away from the money', async ({ page }) => {
  const subdomain = addBrand()
  addAccounts(subdomain)
  await signInAsAdmin(page, subdomain)
  await page.goto('/menu')
  await expectHeading(page, 'Menu')
  await expect(
    page.getByRole('main').getByRole('link', { name: 'Keuangan' }),
  ).toHaveCount(0)
  await page.goto('/finance')
  await expect(page.getByText(/^Belum ada izin/)).toBeVisible()
})
