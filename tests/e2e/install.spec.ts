import { expect, test } from '@playwright/test'
import { expectHeading, expectToFit, signInAsStaff } from './accounts-helpers'

const iphone =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1'

test('the browser accepts the app as installable', async ({ page }) => {
  await page.goto('/')
  await expectHeading(page, 'Masuk')
  const browser = await page.context().newCDPSession(page)
  const { errors, data } = await browser.send('Page.getAppManifest')
  expect(errors).toEqual([])
  expect(JSON.parse(data ?? '')).toMatchObject({ display: 'standalone', scope: '/' })
  const { installabilityErrors } = await browser.send('Page.getInstallabilityErrors')
  const problems = installabilityErrors.map(({ errorId }) => errorId)
  expect(problems.filter((problem) => problem !== 'in-incognito')).toEqual([])
})

test.describe('on an iPhone', () => {
  test.use({ userAgent: iphone })

  test('the steps open from the sign-in page and close with back', async ({
    page,
  }, testInfo) => {
    await page.goto('/sign-in')
    await page.getByRole('button', { name: 'Pasang di HP' }).click()
    await expect(page.getByText('Tambah ke Layar Utama')).toBeVisible()
    await expectToFit(page, testInfo, 'install-steps')
    await page.goBack()
    await expect(page.getByRole('dialog')).toBeHidden()
    await expectHeading(page, 'Masuk')
  })
})

test('the floating menu stays clear of the edges of a phone', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'laptops have no floating menu')
  await signInAsStaff(page)
  const menu = page.getByRole('navigation', { name: 'Menu bawah' }).getByRole('list')
  const before = await menu.boundingBox()
  const browser = await page.context().newCDPSession(page)
  await browser.send('Emulation.setSafeAreaInsetsOverride', {
    insets: { bottom: 34, left: 47, right: 47 },
  })
  await expect
    .poll(async () => (before?.y ?? 0) - ((await menu.boundingBox())?.y ?? 0))
    .toBe(34)
  expect((await menu.boundingBox())?.x).toBeGreaterThanOrEqual(43)
})
