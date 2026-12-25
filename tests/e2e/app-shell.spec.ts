import { expect, test } from '@playwright/test'
import { expectHeading, expectToFit } from './accounts-helpers'

const pages = [
  { name: 'sign-in', path: '/', heading: 'Masuk' },
  { name: 'sign-up', path: '/sign-up', heading: 'Daftar' },
  { name: 'forgot-password', path: '/forgot-password', heading: 'Lupa kata sandi' },
  { name: 'not-found', path: '/unknown', heading: 'Halaman tidak ada' },
]

for (const { name, path, heading } of pages) {
  test(`${name} page fits the screen width`, async ({ page }, testInfo) => {
    await page.goto(path)
    await expectHeading(page, heading)
    await expect(page).toHaveTitle('Maryam Premium')
    await expect(page.getByRole('link', { name: 'Maryam Premium' })).toBeInViewport({
      ratio: 1,
    })
    await expectToFit(page, testInfo, name)
  })
}

test('an unknown address leads back to the first page', async ({ page }) => {
  await page.goto('/unknown')
  await page.getByRole('link', { name: 'Ke Beranda' }).click()
  await expectHeading(page, 'Masuk')
})

test('the back button returns to the page before', async ({ page }) => {
  await page.goto('/sign-in')
  await page.getByRole('link', { name: 'Daftar' }).click()
  await expectHeading(page, 'Daftar')
  await page.goBack()
  await expectHeading(page, 'Masuk')
})

test('colors follow the phone, light or dark', async ({ page }) => {
  await page.goto('/sign-in')
  const background = () =>
    page.evaluate(() => getComputedStyle(document.body).backgroundColor)
  await page.emulateMedia({ colorScheme: 'light' })
  expect(await background()).toBe('rgb(255, 255, 255)')
  await page.emulateMedia({ colorScheme: 'dark' })
  expect(await background()).toBe('rgb(26, 21, 23)')
})
