import { expect, test } from '@playwright/test'

const halaman = [
  { alamat: '/', judul: 'Beranda' },
  { alamat: '/alamat-salah', judul: 'Halaman tidak ada' },
]

for (const { alamat, judul } of halaman) {
  test(`${judul} muat di layar`, async ({ page }, info) => {
    await page.goto(alamat)
    await expect(page.getByRole('heading', { name: judul })).toBeVisible()
    const lebar = await page.evaluate(() => ({
      isi: document.documentElement.scrollWidth,
      layar: window.innerWidth,
    }))
    expect(lebar.isi).toBeLessThanOrEqual(lebar.layar)
    await page.screenshot({ path: info.outputPath(`${judul}.png`), fullPage: true })
  })
}

test('alamat yang salah bisa kembali ke Beranda', async ({ page }) => {
  await page.goto('/alamat-salah')
  await page.getByRole('link', { name: 'Ke Beranda' }).click()
  await expect(page.getByRole('heading', { name: 'Beranda' })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('heading', { name: 'Halaman tidak ada' })).toBeVisible()
})
