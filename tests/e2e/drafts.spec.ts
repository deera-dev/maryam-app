import { expect, type Page, test } from '@playwright/test'
import { expectHeading, expectToFit } from './accounts-helpers'
import { addBrand, signInAsAdmin } from './brand-helpers'

const name = (page: Page) => page.getByLabel('Nama brand')
const status = (page: Page) => page.locator('form').getByRole('status')

async function openSettings(page: Page) {
  await page.goto('/settings/brand')
  await expectHeading(page, 'Pengaturan brand')
}

test('a closed form opens again with everything that was typed', async ({
  page,
}, testInfo) => {
  await signInAsAdmin(page, addBrand())
  await openSettings(page)
  await expect(name(page)).toBeVisible()
  await expectToFit(page, testInfo, 'brand-settings')
  await name(page).fill('Brand Setengah Jadi')
  await expect(status(page)).toHaveText('Disimpan sebagai draf')

  await page.reload()
  await expect(name(page)).toHaveValue('Brand Setengah Jadi')
  await page.getByLabel('Alamat').fill('Jalan Contoh 1')
  await page.getByRole('link', { name: 'Beranda' }).click()
  await expectHeading(page, 'Beranda')
  await expect(page.getByText('Disimpan sebagai draf')).toBeVisible()
  await page.goto('/account/drafts')
  await expectHeading(page, 'Draf')
  const drafts = page.getByRole('list', { name: 'Draf' }).getByRole('link')
  await expect(drafts).toHaveCount(1)
  await expectToFit(page, testInfo, 'drafts')
  await drafts.click()
  await expect(page.getByLabel('Alamat')).toHaveValue('Jalan Contoh 1')
  await expectToFit(page, testInfo, 'brand-settings-draft')

  await page.getByRole('button', { name: 'Mulai baru' }).click()
  await expect(name(page)).toHaveValue('Brand Tes')
})

test('two people cannot overwrite each other', async ({ page, browser }, testInfo) => {
  const subdomain = addBrand()
  await signInAsAdmin(page, subdomain)
  const second = await browser.newContext({
    baseURL: new URL(page.url()).origin,
    viewport: page.viewportSize(),
  })
  const colleague = await second.newPage()
  await signInAsAdmin(colleague, subdomain)

  await openSettings(page)
  await name(page).fill('Dari orang pertama')
  await expect(status(page)).toHaveText('Disimpan sebagai draf')

  await openSettings(colleague)
  await expect(colleague.getByText(/^Sedang diisi oleh/)).toBeVisible()
  await expect(name(colleague)).toBeDisabled()
  await expectToFit(colleague, testInfo, 'brand-settings-watched')
  await colleague.getByRole('button', { name: 'Ambil alih' }).click()
  await expect(name(colleague)).toBeEnabled()
  await expect(name(colleague)).toHaveValue('Dari orang pertama')
  await name(colleague).fill('Dari orang kedua')
  await expect(status(colleague)).toHaveText('Disimpan sebagai draf')

  await name(page).fill('Telat')
  await expect(page.getByText(/^Sedang diisi oleh/)).toBeVisible()
  await expect(name(page)).toHaveValue('Dari orang kedua')
  await second.close()
})

test('the text stays on screen while the internet is down', async ({ page, context }) => {
  await signInAsAdmin(page, addBrand())
  await openSettings(page)
  await expect(name(page)).toBeVisible()
  await context.setOffline(true)
  await name(page).fill('Tanpa internet')
  await expect(status(page)).toHaveText('Internet putus. Isian belum tersimpan.')
  await expect(name(page)).toHaveValue('Tanpa internet')
  await context.setOffline(false)
  await expect(status(page)).toHaveText('Disimpan sebagai draf')
})
