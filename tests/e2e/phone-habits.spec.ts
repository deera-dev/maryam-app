import { expect, test } from '@playwright/test'
import { expectHeading, expectToFit, signInAsStaff } from './accounts-helpers'

test('the back button closes a sheet first, then goes back, and never leaves home', async ({
  page,
  isMobile,
}, testInfo) => {
  await signInAsStaff(page)
  await page.getByRole('link', { name: 'Akun' }).click()
  await page.getByRole('button', { name: /Tampilan/ }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await expectToFit(page, testInfo, 'theme-sheet')

  await page.goBack()
  await expect(page.getByRole('dialog')).toBeHidden()
  await expectHeading(page, 'Akun')
  await page.goBack()
  await expectHeading(page, 'Beranda')

  test.skip(!isMobile, 'only phones keep the app on the home page')
  await page.getByRole('heading', { name: 'Beranda' }).click()
  await page.goBack()
  await expectHeading(page, 'Beranda')
})

test('the browser bar follows the chosen colors', async ({ page }) => {
  await signInAsStaff(page)
  await page.getByRole('link', { name: 'Akun' }).click()
  await page.getByRole('button', { name: /Tampilan/ }).click()
  await page.getByRole('button', { name: 'Gelap' }).click()
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute(
    'content',
    'rgb(26, 21, 23)',
  )
  await page.reload()
  await expectHeading(page, 'Akun')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
})

test('large text still fits the screen', async ({ page }, testInfo) => {
  await signInAsStaff(page)
  await page.getByRole('link', { name: 'Akun' }).click()
  await page.getByLabel('Teks besar').check()
  await expectToFit(page, testInfo, 'account-large-text')
  await page.getByRole('button', { name: 'Keluar' }).click()
  await expectHeading(page, 'Masuk')
  await expectToFit(page, testInfo, 'sign-in-large-text')
  await page.getByRole('link', { name: 'Daftar' }).click()
  await expectHeading(page, 'Daftar')
  await expectToFit(page, testInfo, 'sign-up-large-text')
})
