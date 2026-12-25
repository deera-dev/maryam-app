import { expect, test } from '@playwright/test'

const pages = [
  { name: 'home', path: '/', heading: 'Beranda' },
  { name: 'not-found', path: '/unknown', heading: 'Halaman tidak ada' },
]

for (const { name, path, heading } of pages) {
  test(`${name} page fits the screen width`, async ({ page }, testInfo) => {
    await page.goto(path)
    await expect(page.getByRole('heading', { name: heading })).toBeVisible()
    await expect(page).toHaveTitle('Maryam Premium')
    await expect(page.getByRole('link', { name: 'Maryam Premium' })).toBeInViewport({
      ratio: 1,
    })
    const width = await page.evaluate(() => ({
      content: document.documentElement.scrollWidth,
      viewport: window.innerWidth,
    }))
    expect(width.content).toBeLessThanOrEqual(width.viewport)
    await page.screenshot({ path: testInfo.outputPath(`${name}.png`), fullPage: true })
  })
}

test('an unknown address leads back to the home page', async ({ page }) => {
  await page.goto('/unknown')
  await page.getByRole('link', { name: 'Ke Beranda' }).click()
  await expect(page.getByRole('heading', { name: 'Beranda' })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('heading', { name: 'Halaman tidak ada' })).toBeVisible()
})
