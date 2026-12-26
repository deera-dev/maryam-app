import { expect, type Page, test } from '@playwright/test'
import { expectHeading } from './accounts-helpers'
import { addBrand, signInAsAdmin } from './brand-helpers'

const missing = { status: 200, contentType: 'text/html', body: '<!doctype html>' }

async function removeFile(page: Page, file: string, timesOpened: number) {
  let opened = 0
  page.on('domcontentloaded', () => {
    opened += 1
  })
  await page.route(`**/assets/${file}-*.js`, (route) =>
    opened < timesOpened ? route.fulfill(missing) : route.continue(),
  )
}

test('the app starts by itself while a new version is still arriving', async ({
  page,
}) => {
  let requests = 0
  await page.route('**/assets/index-*.js', (route) => {
    requests += 1
    return requests <= 2 ? route.fulfill(missing) : route.continue()
  })
  await page.goto('/sign-in')
  await expectHeading(page, 'Masuk')
  expect(requests).toBe(3)
})

test('a script added by the hosting does not restart the app', async ({ page }) => {
  await page.route('**/sign-in', async (route) => {
    const response = await route.fetch()
    const html = await response.text()
    const added = '<script defer src="https://static.example.com/beacon.js"></script>'
    await route.fulfill({ response, body: html.replace('</body>', `${added}</body>`) })
  })
  let opened = 0
  page.on('domcontentloaded', () => {
    opened += 1
  })
  await page.goto('/sign-in')
  await expectHeading(page, 'Masuk')
  await page.waitForTimeout(3000)
  await expect(page.getByText('Sebentar, aplikasinya dibuka lagi.')).toBeHidden()
  expect(opened).toBe(1)
})

test('a page of the old version opens in the new one', async ({ page }) => {
  await page.goto('/sign-in')
  await expectHeading(page, 'Masuk')
  await removeFile(page, 'sign-up-page', 1)
  await page.getByRole('link', { name: 'Daftar' }).click()
  await expectHeading(page, 'Daftar')
})

test('a form survives the change to a new version', async ({ page }) => {
  await signInAsAdmin(page, addBrand())
  await page.goto('/settings/brand')
  await expectHeading(page, 'Pengaturan brand')
  await removeFile(page, 'account-page', 1)
  await page.getByLabel('Nama brand').fill('Brand Setengah Jadi')
  await page.getByRole('link', { name: 'Akun', exact: true }).first().click()
  await expectHeading(page, 'Akun')
  await page.goto('/settings/brand')
  await expect(page.getByLabel('Nama brand')).toHaveValue('Brand Setengah Jadi')
})
