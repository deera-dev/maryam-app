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
    'Serahkan ke penjahit',
    'Terima setor',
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
  await page.getByRole('link', { name: 'Riwayat' }).click()
  await expectHeading(page, 'Riwayat')
  await expectToFit(page, testInfo, 'history')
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
  await page.getByLabel('Cari menu').fill('bahan')
  const found = page.getByRole('region', { name: 'Bahan' }).last()
  await expect(found.getByRole('link', { name: 'Terima bahan' })).toBeVisible()
  await expectToFit(page, testInfo, 'menu')
})
