import { expect, test } from '@playwright/test'
import {
  approve,
  expectHeading,
  expectToFit,
  newUsername,
  openAccount,
  password,
  signIn,
  signOut,
  signUp,
} from './accounts-helpers'

test('new staff sign up, wait for approval, then work', async ({ page }, testInfo) => {
  const username = newUsername()
  await signUp(page, username)
  await expectToFit(page, testInfo, 'waiting')

  approve(username)
  await page.getByRole('button', { name: 'Cek lagi' }).click()
  await expectHeading(page, 'Beranda')

  await signOut(page)
  await expectHeading(page, 'Masuk')
  await signIn(page, username)
  await expectHeading(page, 'Beranda')
})

test('an owner gets in with only a password', async ({ page }) => {
  const username = newUsername()
  await signUp(page, username)
  approve(username, 'owner')
  await page.getByRole('button', { name: 'Cek lagi' }).click()
  await expectHeading(page, 'Beranda')

  await signOut(page)
  await signIn(page, username)
  await expectHeading(page, 'Beranda')
})

test('staff change their own password', async ({ page }, testInfo) => {
  const username = newUsername()
  await signUp(page, username)
  approve(username)
  await page.getByRole('button', { name: 'Cek lagi' }).click()
  await expectHeading(page, 'Beranda')

  await openAccount(page)
  await page.getByRole('button', { name: 'Ganti kata sandi' }).click()
  const sheet = page.getByRole('dialog', { name: 'Ganti kata sandi' })
  await expect(sheet).toBeVisible()
  await expectToFit(page, testInfo, 'own-password')
  await sheet.getByLabel('Kata sandi baru', { exact: true }).fill('gamis-biru-2026')
  await sheet.getByLabel('Kata sandi sekarang', { exact: true }).fill('keliru-sekali')
  await sheet.getByRole('button', { name: 'Simpan' }).click()
  await expect(sheet.getByText('Kata sandi sekarang salah.')).toBeVisible()

  await sheet.getByLabel('Kata sandi sekarang', { exact: true }).fill(password)
  await sheet.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByText('Kata sandi diganti')).toBeVisible()
  await expect(sheet).toBeHidden()

  await signOut(page)
  await signIn(page, username, 'gamis-biru-2026')
  await expectHeading(page, 'Beranda')
})
