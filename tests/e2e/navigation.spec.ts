import { expect, type Page, test } from '@playwright/test'
import {
  expectHeading,
  expectToFit,
  newUsername,
  signInAsStaff,
  signOut,
  signUp,
} from './accounts-helpers'

function tasks(page: Page) {
  return page.getByRole('navigation', { name: 'Tugas' }).getByRole('link')
}

test('staff see their own tasks and reach every page', async ({ page }, testInfo) => {
  await signInAsStaff(page, 'sewing')
  await expect(tasks(page)).toHaveText([
    /^Serahkan ke penjahit/,
    'Terima setoran',
    'Kartu jahit',
    'Bayar upah',
    'Kasbon',
    'Pekerja',
  ])
  await expect(page.getByText('Tidak ada yang menunggu')).toBeVisible()
  await expectToFit(page, testInfo, 'home-staff')

  await tasks(page).first().click()
  await expectHeading(page, 'Serahkan ke penjahit')
  await expectToFit(page, testInfo, 'task')
  await page.goBack()
  await expectHeading(page, 'Halo')
  await page.goto('/menu')
  await expectHeading(page, 'Menu')
  await expectToFit(page, testInfo, 'menu-staff')
})

test('an owner gets the full menu where the screen has room', async ({
  page,
  isMobile,
}, testInfo) => {
  await signUp(page, newUsername())
  await signOut(page)
  await signInAsStaff(page, 'owner')
  await expect(page.getByRole('link', { name: /staf baru minta akses/ })).toBeVisible()
  await expectToFit(page, testInfo, 'home-owner')
  await expect(page.getByRole('navigation', { name: 'Menu samping' })).toBeVisible({
    visible: !isMobile,
  })

  await page.goto('/menu')
  const main = page.getByRole('main')
  await expectHeading(page, 'Menu')
  await expectToFit(page, testInfo, 'menu-owner')
  await page.getByLabel('Cari menu').fill('kasbon')
  await expect(main.getByRole('link', { name: 'Kasbon' }).last()).toBeVisible()
  await expectToFit(page, testInfo, 'menu-search')

  await page.goto('/payroll')
  const wages = page.getByRole('navigation', { name: 'Isi menu Upah' })
  await expect(wages.getByRole('link')).toHaveCount(5)
  await expectToFit(page, testInfo, 'section-wages')
  await wages.getByRole('link', { name: 'Kasbon' }).click()
  await expectHeading(page, 'Kasbon')
  await page.goto('/supplies')
  await expect(page.getByRole('navigation', { name: 'Isi menu Alat' })).toBeVisible()
  await expectToFit(page, testInfo, 'section-supplies')
  await page.goto('/settings')
  await expect(main.getByRole('link', { name: 'Alasan reject' })).toBeVisible()
  await expectToFit(page, testInfo, 'section-settings')
})
