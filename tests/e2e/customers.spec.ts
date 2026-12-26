import { expect, type Page, test } from '@playwright/test'
import { expectToFit } from './accounts-helpers'
import { addBrand, addStore, signInAsAdmin, signInAsCashier } from './brand-helpers'

async function sellOne(page: Page, isPhone: boolean) {
  await page.goto('/sales/new')
  await page.getByRole('button', { name: /^Midi/ }).first().click()
  await page.getByRole('button', { name: 'Masukkan' }).click()
  if (isPhone) await page.getByRole('button', { name: 'Keranjang' }).click()
}

async function orderOne(page: Page) {
  await page.getByLabel('Dikirim dari').selectOption('Toko 1')
  await page.getByRole('button', { name: 'Kode model' }).click()
  await page
    .getByRole('dialog', { name: 'Pilih kode model' })
    .getByRole('button', { name: /W-001-WLF/ })
    .click()
  await page.getByRole('button', { name: 'Selesai, 1 dipilih' }).click()
  await page
    .getByRole('region', { name: 'W-001-WLF' })
    .getByRole('group', { name: 'Jual per seri' })
    .getByLabel('Midi')
    .fill('1')
}

test('buyers fill the list themselves and are picked the next time', async ({
  page,
}, testInfo) => {
  test.setTimeout(120_000)
  const isPhone = testInfo.project.name.startsWith('phone')
  const subdomain = addBrand()
  addStore(subdomain)
  await signInAsAdmin(page, subdomain)

  await page.goto('/orders/new')
  await page.getByText('Online', { exact: true }).click()
  await page.getByLabel('Nama pembeli').fill('Pembeli Contoh')
  await page.getByLabel('Nomor HP').fill('0812 0000 1111')
  await page.getByLabel('Alamat').fill('Jalan Contoh 1')
  await orderOne(page)
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByRole('heading', { name: 'Pembeli Contoh' })).toBeVisible()

  await page.goto('/orders/new')
  await page.getByText('Online', { exact: true }).click()
  await page.getByLabel('Nama pembeli').fill('contoh')
  const known = page.getByRole('list', { name: 'Pernah belanja' })
  await expect(known).toContainText('0812 0000 1111')
  await expectToFit(page, testInfo, 'order-known-buyer')
  await known.getByRole('button', { name: /Pembeli Contoh/ }).click()
  await expect(page.getByLabel('Alamat')).toHaveValue('Jalan Contoh 1')
  await expectToFit(page, testInfo, 'order-picked-buyer')

  await sellOne(page, isPhone)
  await page.getByLabel(/^Nama atau nomor HP pembeli/).fill('+62 812 3333 4444')
  await page.getByRole('button', { name: /^Pembeli baru/ }).click()
  await page.getByLabel('Nama pembeli').fill('Contoh Toko')
  await expectToFit(page, testInfo, 'sale-new-buyer')
  await page.getByRole('button', { name: 'Bayar' }).click()
  await expect(page.getByRole('heading', { name: /^ST-/ })).toBeVisible()

  await page.goto('/customers')
  const people = page.getByRole('list', { name: 'Pembeli' })
  await expect(people.getByRole('listitem')).toHaveCount(2)
  await expectToFit(page, testInfo, 'customers')
  await people.getByRole('link', { name: /Pembeli Contoh/ }).click()
  await expect(page.getByRole('list', { name: 'Belanja' })).toContainText('PS-')
  await expectToFit(page, testInfo, 'customer')
  await page.getByRole('tab', { name: 'Isi' }).click()
  await page.getByRole('button', { name: 'Gabungkan' }).click()
  const merging = page.getByRole('dialog', { name: 'Gabungkan' })
  await merging.getByRole('button', { name: /Contoh Toko/ }).click()
  await expectToFit(page, testInfo, 'customer-merge')
  await merging.getByRole('button', { name: 'Gabungkan sekarang' }).click()
  await expect(page.getByRole('list', { name: 'Yang sudah digabung' })).toContainText(
    'Contoh Toko',
  )
  await expectToFit(page, testInfo, 'customer-merged')
  await page.getByRole('tab', { name: 'Belanja' }).click()
  await expect(page.getByRole('list', { name: 'Belanja' })).toContainText('ST-')
  await page.goto('/customers')
  await expect(people.getByRole('listitem')).toHaveCount(1)
})

test('a cashier finds a buyer without seeing the contact', async ({ page }, testInfo) => {
  test.setTimeout(90_000)
  const isPhone = testInfo.project.name.startsWith('phone')
  const subdomain = addBrand()
  addStore(subdomain)
  await signInAsCashier(page, subdomain)
  await sellOne(page, isPhone)
  await page.getByLabel(/^Nama atau nomor HP pembeli/).fill('Contoh Toko')
  await page.getByLabel('Nomor HP', { exact: true }).fill('0812 3333 4444')
  await page.getByRole('button', { name: 'Bayar' }).click()
  await expect(page.getByRole('heading', { name: /^ST-/ })).toBeVisible()

  await sellOne(page, isPhone)
  await page.getByLabel(/^Nama atau nomor HP pembeli/).fill('conto')
  const known = page.getByRole('list', { name: 'Pernah belanja' })
  await expect(known).toContainText('nomornya berakhiran 444')
  await expect(known).not.toContainText('3333')
  await expectToFit(page, testInfo, 'sale-known-buyer')
  await known.getByRole('button').click()
  await expectToFit(page, testInfo, 'sale-picked-buyer')
  await page.getByRole('button', { name: 'Bayar' }).click()
  await expect(page.getByRole('heading', { name: /^ST-/ })).toBeVisible()
  await page.goto('/customers')
  await expect(page.getByText(/Belum ada izin/)).toBeVisible()
})
