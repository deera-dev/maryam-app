import { expect, test } from '@playwright/test'
import {
  expectHeading,
  expectToFit,
  newUsername,
  password,
  signIn,
  signInAsStaff,
  signOut,
} from './accounts-helpers'

test('an owner creates an account, and only the developer sets a new password for it', async ({
  page,
}, testInfo) => {
  const username = newUsername()
  const newPassword = 'another-long-password'

  await signInAsStaff(page, 'owner')
  await page.goto('/staff')
  await page.getByRole('link', { name: 'Buat akun' }).click()
  await expectHeading(page, 'Buat akun')
  await page.getByLabel('Nama pengguna').fill(username)
  await page.getByLabel('Kata sandi sementara', { exact: true }).fill(password)
  await page.getByText('Kasir', { exact: true }).click()
  await page.getByText('Toko 1', { exact: true }).click()
  await expectToFit(page, testInfo, 'staff-new')
  await page.getByRole('button', { name: 'Buat akun' }).click()
  await expectHeading(page, username)
  await expect(page.getByText('Aktif', { exact: true })).toBeVisible()
  await expectToFit(page, testInfo, 'staff-created')
  await expect(page.getByRole('button', { name: 'Tutup akun' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Ganti kata sandi' })).toBeHidden()
  const address = page.url()

  await signOut(page)
  await signIn(page, username)
  await expectHeading(page, 'Ganti kata sandi dulu')
  await expectToFit(page, testInfo, 'first-password')
  await page.goto('/staff')
  await expectHeading(page, 'Ganti kata sandi dulu')
  await page.getByLabel('Kata sandi sekarang', { exact: true }).fill(password)
  await page.getByLabel('Kata sandi baru', { exact: true }).fill('gamis-biru-2026')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByRole('heading', { name: 'Ganti kata sandi dulu' })).toBeHidden()
  await page.goto('/')
  await expectHeading(page, 'Beranda')
  await signOut(page)

  await signInAsStaff(page, 'developer')
  await page.goto(address)
  await page.getByRole('button', { name: 'Ganti kata sandi' }).click()
  await page.getByLabel('Kata sandi baru', { exact: true }).fill(newPassword)
  await expectToFit(page, testInfo, 'staff-set-password')
  await page.getByRole('button', { name: 'Simpan' }).last().click()
  await expect(page.getByRole('dialog')).toBeHidden()
  await page.getByRole('tab', { name: 'Riwayat' }).click()
  await expect(page.getByRole('tabpanel').getByText('Kata sandi diganti')).toBeVisible()

  await signOut(page)
  await signIn(page, username)
  await expect(page.getByText('Nama pengguna atau kata sandi salah.')).toBeVisible()
  await signIn(page, username, newPassword)
  await expectHeading(page, 'Beranda')
})
