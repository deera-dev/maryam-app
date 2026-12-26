import { expect, type Page, test } from '@playwright/test'
import { runSql } from '../run-sql'
import { expectHeading, expectToFit, newUsername, signUp } from './accounts-helpers'
import { addBrand, addCut, addPassedPieces } from './brand-helpers'

async function signInAsOwnerOf(page: Page, subdomain: string) {
  const username = newUsername()
  await signUp(page, username)
  runSql(`
    with company as (insert into public.companies (name) values ('${subdomain}') returning id),
    moved as (
      update public.brands set company_id = company.id from company
      where brands.subdomain = '${subdomain}'
    )
    update public.staff set company_id = company.id from company where staff.username = '${username}';
    select private.make_owner('${username}')
  `)
  await page.getByRole('button', { name: 'Cek lagi' }).click()
  await expectHeading(page, 'Halo')
}

async function paste(page: Page, label: string, text: string) {
  await page.getByLabel(label).evaluate((cell, copied) => {
    const clipboardData = new DataTransfer()
    clipboardData.setData('text/plain', copied)
    cell.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true }))
  }, text)
}

function useFabric(subdomain: string) {
  runSql(`
    insert into public.fabric_usages (brand_id, product_model_id, fabric_lot_id, quantity)
    select models.brand_id, models.id, lots.id, 5
    from public.product_models as models
    join public.brands on brands.id = models.brand_id and brands.subdomain = '${subdomain}'
    join public.fabric_lots as lots on lots.brand_id = models.brand_id
  `)
}

test('the fixed costs join the cost of every model', async ({ page }, testInfo) => {
  test.setTimeout(120_000)
  const subdomain = addBrand()
  addCut(subdomain)
  addPassedPieces(subdomain)
  await signInAsOwnerOf(page, subdomain)

  await page.goto('/products/costs')
  await expect(page.getByText('Belum lengkap').first()).toBeVisible()
  await expectToFit(page, testInfo, 'costs-incomplete')
  await page.getByRole('link', { name: /W-001-WLF/ }).click()
  await expect(page.getByText(/^Belum dicatat: .*Biaya tetap/)).toBeVisible()
  await expectToFit(page, testInfo, 'cost-incomplete')
  await page.getByRole('link', { name: 'Isi Biaya tetap' }).click()

  await expect(page.getByLabel('Nama biaya, baris 1')).toBeVisible()
  await expect(page.getByLabel('Berlaku mulai')).toHaveValue('2026-12-20')
  await expectToFit(page, testInfo, 'fixed-costs-empty')
  await paste(
    page,
    'Nama biaya, baris 1',
    'Rincian\tToko\tPer pcs\tTotal setahun\tPcs setahun\nListrik\t\tRp 1.200\t\t\nGaji\t\t\t1.000.000\t300\nSewa\tToko 1\t\t600.000\t300',
  )
  const added = page.getByRole('region', { name: 'Tambahan per pcs' })
  await expect(added).toContainText('Rp 4.700')
  await expect(added).toContainText('1 kode yang sudah dipotong ikut memakai')
  await expectToFit(page, testInfo, 'fixed-costs-form')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByRole('region', { name: 'Toko 1' })).toContainText('Rp 2.000')
  await expectToFit(page, testInfo, 'fixed-costs')

  await page.goto('/products/costs')
  await page.getByRole('link', { name: /W-001-WLF/ }).click()
  await expect(page.getByText(/^Belum dicatat: Kain/)).toBeVisible()
  await expectToFit(page, testInfo, 'cost-more')
  useFabric(subdomain)
  await page.reload()
  await expect(page.getByLabel('HPP per pcs')).toContainText('HPP masuk Toko 1')
  await expectToFit(page, testInfo, 'cost-complete')
  await page.goto('/products/costs')
  await expect(page.getByRole('table', { name: 'HPP' })).toContainText('HPP produksi')
  await expectToFit(page, testInfo, 'costs')
})

test('a change starts on its own day, and can be taken back', async ({
  page,
}, testInfo) => {
  test.setTimeout(120_000)
  const subdomain = addBrand()
  addCut(subdomain)
  addPassedPieces(subdomain)
  await signInAsOwnerOf(page, subdomain)
  await page.goto('/settings')
  await page.getByRole('main').getByRole('link', { name: 'Biaya tetap' }).click()
  await page.getByLabel('Nama biaya, baris 1').fill('Listrik')
  await page.getByLabel('Per pcs, baris 1').fill('1200')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByText('Berlaku', { exact: true })).toBeVisible()

  await page.getByRole('tab', { name: 'Ubah' }).click()
  await expect(page.getByLabel('Per pcs, baris 1')).toHaveValue('1.200')
  await page.getByLabel('Per pcs, baris 1').fill('1500')
  await expect(page.getByText(/^Belum ada kode yang dipotong/)).toBeVisible()
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByRole('region', { name: 'Produksi' })).toContainText('Rp 1.500')

  await page.getByRole('tab', { name: 'Semua tanggal' }).click()
  const table = page.getByRole('table', { name: 'Semua tanggal' })
  await expect(table.locator('tbody tr')).toHaveCount(2)
  await expectToFit(page, testInfo, 'fixed-cost-dates')
  await table.getByRole('link').first().click()
  await page.getByRole('button', { name: 'Batalkan biaya ini' }).click()
  const sheet = page.getByRole('dialog', { name: 'Batalkan biaya ini' })
  await sheet.getByLabel('Alasan').fill('Salah ketik')
  await sheet.getByRole('button', { name: 'Batalkan biaya ini' }).click()
  await expect(page.getByText(/Alasan: Salah ketik/)).toBeVisible()
  await expectToFit(page, testInfo, 'fixed-cost-voided')
  await page.getByRole('tab', { name: 'Riwayat' }).click()
  await expect(page.getByText('Biaya tetap disimpan')).toBeVisible()
  await expectToFit(page, testInfo, 'fixed-cost-history')
  await page.goto('/settings/fixed-costs')
  await expect(page.getByRole('region', { name: 'Produksi' })).toContainText('Rp 1.200')
})
