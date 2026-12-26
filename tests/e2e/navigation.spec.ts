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
  return page.getByRole('navigation', { name: 'Tugas', exact: true }).getByRole('link')
}

test('staff see their own tasks and reach every page', async ({ page }, testInfo) => {
  await signInAsStaff(page, 'sewing')
  await expect(page.getByRole('navigation', { name: 'Tugas utama' })).toContainText(
    'Terima setoran',
  )
  await expect(tasks(page)).toHaveText([
    'Bikin kartu jahit',
    'Kartu jahit',
    'Bayar upah',
    'Kasbon',
    'Pekerja',
  ])
  await expect(page.getByText('Tidak ada yang menunggu')).toBeVisible()
  await expectToFit(page, testInfo, 'home-staff')

  await tasks(page).first().click()
  await expectHeading(page, 'Bikin kartu jahit')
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
  await main.getByRole('link', { name: 'Upah', exact: true }).last().click()
  const wages = main.getByRole('navigation', { name: 'Isi menu Upah & gaji' })
  await expect(wages.getByRole('link')).toHaveCount(6)
  await expectToFit(page, testInfo, 'section-wages')
  await wages.getByRole('link', { name: 'Kasbon' }).click()
  await expectHeading(page, 'Kasbon')
  const sides = main.getByRole('navigation', { name: 'Punya siapa' })
  await expect(sides.getByRole('link', { name: 'Borongan' })).toBeVisible()
  await expectToFit(page, testInfo, 'cash-advances-sides')
  await sides.getByRole('link', { name: 'Staf' }).click()
  await expectHeading(page, 'Kasbon staf')
  await expectToFit(page, testInfo, 'staff-advances-sides')
  await page.goto('/supplies')
  await expect(
    main.getByRole('navigation', { name: 'Isi menu Bahan & alat' }),
  ).toBeVisible()
  await expectToFit(page, testInfo, 'section-supplies')
  await page.goto('/settings')
  await expect(main.getByRole('link', { name: 'Alasan reject' })).toBeVisible()
  await expectToFit(page, testInfo, 'section-settings')
})
