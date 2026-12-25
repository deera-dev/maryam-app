import { expect, type Page, test } from '@playwright/test'
import {
  expectHeading,
  expectToFit,
  linkFromEmail,
  newUsername,
  runSql,
  signIn,
  signInAsStaff,
  signOut,
  signUp,
} from './accounts-helpers'

function rows(page: Page) {
  return page.getByRole('list', { name: 'Staf' }).getByRole('link')
}

async function signInAsOwner(page: Page) {
  const username = newUsername()
  await signUp(page, username)
  await page.goto(await linkFromEmail(`${username}@example.test`, 'signup'))
  await expectHeading(page, 'Menunggu disetujui')
  runSql(`select private.make_owner('${username}')`)
  await page.getByRole('button', { name: 'Cek lagi' }).click()
  await expectHeading(page, 'Beranda')
}

async function openStaff(page: Page, username: string) {
  await page.goto('/staff')
  await page.getByRole('searchbox', { name: 'Cari nama staf' }).fill(username)
  await expect(rows(page)).toHaveCount(1)
}

test('an owner approves someone who signed up, who then starts working', async ({
  page,
}, testInfo) => {
  const newcomer = newUsername()
  await signUp(page, newcomer)
  await page.goto(await linkFromEmail(`${newcomer}@example.test`, 'signup'))
  await expectHeading(page, 'Menunggu disetujui')
  await signOut(page)

  await signInAsOwner(page)
  await page.getByRole('link', { name: /staf baru minta akses/ }).click()
  await expectHeading(page, 'Staf')
  await expect(rows(page).first()).toContainText('Menunggu')
  await expectToFit(page, testInfo, 'staff-list')

  await openStaff(page, newcomer)
  await rows(page).first().click()
  await expectHeading(page, newcomer)
  await page.getByText('Kasir', { exact: true }).click()
  await page.getByText('Toko 1', { exact: true }).click()
  await page.getByText('Ubah harga', { exact: true }).click()
  await expectToFit(page, testInfo, 'staff-approve')
  await page.getByRole('button', { name: 'Setujui' }).click()
  await expect(page.getByText('Disetujui', { exact: true })).toBeVisible()

  await page.getByRole('tab', { name: 'Riwayat' }).click()
  await expect(page.getByText('Status: Menunggu → Aktif')).toBeVisible()
  await expect(page.getByText('Peran ditambah: Kasir')).toBeVisible()
  await expect(page.getByText('Toko ditambah: Toko 1')).toBeVisible()
  await expect(page.getByText('Izin diberikan: Ubah harga')).toBeVisible()
  await expectToFit(page, testInfo, 'staff-history')

  await signOut(page)
  await signIn(page, newcomer)
  await expectHeading(page, 'Beranda')
  await expect(page.getByRole('link', { name: 'Jual' }).last()).toBeVisible()
  await page.goto('/staff')
  await expect(page.getByText(/Belum ada izin untuk ini/)).toBeVisible()
})

test('filters are remembered, and the back button closes the filter first', async ({
  page,
}, testInfo) => {
  await signInAsStaff(page, 'admin')
  await page.goto('/menu')
  await page.getByRole('main').getByRole('link', { name: 'Staf' }).last().click()
  await expectHeading(page, 'Staf')
  await page.getByRole('button', { name: 'Filter' }).click()
  await page.getByRole('dialog').getByText('Admin', { exact: true }).click()
  await page.getByRole('dialog').getByText('Aktif', { exact: true }).click()
  await expectToFit(page, testInfo, 'staff-filter')
  await page.goBack()
  await expect(page.getByRole('dialog')).toBeHidden()
  await expectHeading(page, 'Staf')
  await expect(rows(page).first()).toContainText('Admin')
  await expectToFit(page, testInfo, 'staff-filtered')

  await page.reload()
  await expect(page.getByRole('button', { name: 'Hapus filter Admin' })).toBeVisible()
  await page.getByRole('button', { name: 'Hapus filter', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Hapus filter Admin' })).toBeHidden()
})

test('a closed account cannot be used until it is opened again', async ({
  page,
}, testInfo) => {
  const username = newUsername()
  await signUp(page, username)
  await page.goto(await linkFromEmail(`${username}@example.test`, 'signup'))
  await expectHeading(page, 'Menunggu disetujui')
  await signOut(page)
  await signInAsStaff(page, 'admin')
  await openStaff(page, username)
  await rows(page).first().click()
  await expect(page.getByText('Menunggu disetujui owner.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Tolak' })).toBeHidden()
  await expectToFit(page, testInfo, 'staff-admin-view')
  await signOut(page)

  await signInAsOwner(page)
  await openStaff(page, username)
  await rows(page).first().click()
  await page.getByRole('button', { name: 'Tolak' }).click()
  await expectToFit(page, testInfo, 'staff-refuse')
  await page.getByRole('dialog').getByRole('button', { name: 'Tolak' }).click()
  await expect(page.getByRole('button', { name: 'Buka lagi akun' })).toBeVisible()
  await expect(page.getByRole('dialog')).toBeHidden()
  await expectToFit(page, testInfo, 'staff-closed')

  await signOut(page)
  await signIn(page, username)
  await expectHeading(page, 'Akun ditutup')
})
