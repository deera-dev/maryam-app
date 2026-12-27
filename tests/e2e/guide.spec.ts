import { expect, type Page, test } from '@playwright/test'
import { expectHeading, expectToFit } from './accounts-helpers'
import { addBrand, signInAsAdmin, signInAsCashier } from './brand-helpers'

function firstGuide(page: Page) {
  return page.getByRole('complementary', { name: 'Baru pertama kali? Mulai dari sini.' })
}

test('a new cashier starts from the daily tasks, and finds an answer later', async ({
  page,
}, testInfo) => {
  const subdomain = addBrand()
  await signInAsCashier(page, subdomain)
  await expect(firstGuide(page).getByRole('listitem')).toHaveCount(5)
  await expectToFit(page, testInfo, 'first-guide')

  await firstGuide(page).getByRole('link', { name: 'Tutup kas di akhir hari' }).click()
  await expectHeading(page, 'Tutup kas di akhir hari')
  const picture = page.getByRole('img', { name: /^Contoh layar/ })
  await expect
    .poll(() => picture.evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBe(780)
  await expectToFit(page, testInfo, 'guide-topic')

  await page.goto('/')
  await firstGuide(page).getByRole('button', { name: 'Oke' }).click()
  await expect(firstGuide(page)).toBeHidden()

  await page.goto('/guide')
  await expectToFit(page, testInfo, 'guide')
  await page.getByRole('tab', { name: 'Tanya jawab' }).click()
  await expectToFit(page, testInfo, 'guide-questions')
  await page.getByLabel('Cari di panduan, misal salah').fill('struk hilang')
  await expect(page.getByText('Struknya hilang?')).toBeVisible()
  await expectToFit(page, testInfo, 'guide-search')
})

test('every task of every role fits on the printed sheet', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'laptop')
  const subdomain = addBrand()
  await signInAsAdmin(page, subdomain)
  await page.goto('/print/guide?role=owner')
  const tasks = page.locator('[data-printed-guide]')
  await expect(tasks.first()).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  const cut = await tasks.evaluateAll((all) =>
    all
      .filter(({ scrollHeight, clientHeight }) => scrollHeight > clientHeight + 1)
      .map((task) => task.getAttribute('data-printed-guide')),
  )
  expect(cut).toEqual([])
})
