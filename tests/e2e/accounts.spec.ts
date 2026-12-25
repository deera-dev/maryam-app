import { test } from '@playwright/test'
import {
  approve,
  expectHeading,
  expectToFit,
  newUsername,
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
