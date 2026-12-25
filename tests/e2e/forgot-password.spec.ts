import { expect, test } from '@playwright/test'
import {
  approve,
  expectHeading,
  expectToFit,
  newUsername,
  signIn,
  signInAsStaff,
  signOut,
  signUp,
} from './accounts-helpers'

const newPassword = 'gamis-biru-2026'

test('someone who forgot their password asks, an owner approves, and they choose a new one', async ({
  page,
  browser,
}, testInfo) => {
  const username = newUsername()
  await signUp(page, username)
  approve(username)
  await signOut(page)

  await page.getByRole('link', { name: 'Lupa kata sandi?' }).click()
  await expectHeading(page, 'Lupa kata sandi')
  await expectToFit(page, testInfo, 'forgot-password')
  await page.getByLabel('Nama pengguna').fill(username)
  await page.getByRole('button', { name: 'Minta kata sandi baru' }).click()
  await expectHeading(page, 'Tunggu disetujui')
  const code = await page.getByText(/^\d{4}$/).innerText()
  await expectToFit(page, testInfo, 'forgot-password-waiting')

  const office = await browser.newContext()
  const owner = await office.newPage()
  await signInAsStaff(owner, 'owner')
  await owner.getByRole('link', { name: /orang lupa kata sandi/ }).click()
  await owner.getByLabel('Cari nama staf').fill(username)
  await expect(owner.getByRole('listitem').filter({ hasText: username })).toHaveCount(1)
  await expectToFit(owner, testInfo, 'password-requests')
  await owner.getByRole('button', { name: new RegExp(username) }).click()
  const sheet = owner.getByRole('dialog', { name: 'Permintaan kata sandi' })
  await sheet.getByLabel('Kode dari orangnya').fill(code)
  await expectToFit(owner, testInfo, 'password-request-sheet')
  await sheet.getByRole('button', { name: 'Setujui' }).click()
  await expect(sheet).toBeHidden()
  await expect(owner.getByText('Tidak ada yang cocok')).toBeVisible()
  await office.close()

  await page.getByRole('button', { name: 'Cek lagi' }).click()
  await expectHeading(page, 'Buat kata sandi baru')
  await expect(page.getByText(/developer/i)).toHaveCount(0)
  await expectToFit(page, testInfo, 'forgot-password-approved')
  await page.getByLabel('Kata sandi baru', { exact: true }).fill(newPassword)
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expectHeading(page, 'Halo')

  await signOut(page)
  await signIn(page, username, newPassword)
  await expectHeading(page, 'Halo')
})
