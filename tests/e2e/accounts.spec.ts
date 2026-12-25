import { expect, test } from '@playwright/test'
import {
  codeFromKey,
  expectHeading,
  expectToFit,
  linkFromEmail,
  newUsername,
  runSql,
  signIn,
  signUp,
} from './accounts-helpers'

test('new staff sign up, wait for approval, then work', async ({ page }, testInfo) => {
  const username = newUsername()
  await signUp(page, username)
  await expectToFit(page, testInfo, 'check-email')

  await page.goto(await linkFromEmail(`${username}@example.test`, 'signup'))
  await expectHeading(page, 'Menunggu disetujui')
  await expectToFit(page, testInfo, 'waiting')

  runSql(`update public.staff set status = 'active' where username = '${username}'`)
  await page.getByRole('button', { name: 'Cek lagi' }).click()
  await expectHeading(page, 'Beranda')

  await page.getByRole('button', { name: 'Keluar' }).click()
  await expectHeading(page, 'Masuk')
  await signIn(page, username)
  await expectHeading(page, 'Beranda')
})

test('an owner sets up a code app and needs its code every time', async ({
  page,
}, testInfo) => {
  const username = newUsername()
  await signUp(page, username)
  await page.goto(await linkFromEmail(`${username}@example.test`, 'signup'))
  await expectHeading(page, 'Menunggu disetujui')

  runSql(`select private.make_owner('${username}')`)
  await page.getByRole('button', { name: 'Cek lagi' }).click()
  await expectHeading(page, 'Pasang verifikasi dua langkah')
  await page.getByRole('button', { name: 'Mulai' }).click()
  const square = page.getByRole('img', { name: 'Kotak untuk dipindai aplikasi kode' })
  await expect(square).toBeVisible()
  expect(
    await square.evaluate((image: HTMLImageElement) => image.naturalWidth),
  ).toBeGreaterThan(0)
  const key = await page.getByText(/^[A-Z2-7]{32}$/).innerText()
  await expectToFit(page, testInfo, 'code-app-setup')
  await page.getByLabel('Kode 6 angka').fill(codeFromKey(key))
  await page.getByRole('button', { name: 'Lanjut' }).click()
  await expectHeading(page, 'Beranda')

  await page.getByRole('button', { name: 'Keluar' }).click()
  await signIn(page, username)
  await expectHeading(page, 'Isi kode verifikasi')
  await expectToFit(page, testInfo, 'code')
  await page.getByLabel('Kode 6 angka').fill(codeFromKey(key))
  await page.getByRole('button', { name: 'Lanjut' }).click()
  await expectHeading(page, 'Beranda')
})

test('a password link also helps staff who never confirmed their email', async ({
  page,
}, testInfo) => {
  const username = newUsername()
  await signUp(page, username)
  await signIn(page, username)
  await expect(page.getByRole('alert')).toContainText('Email belum dikonfirmasi')

  await page.getByRole('link', { name: 'Lupa kata sandi' }).click()
  await page.getByLabel('Email').fill(`${username}@example.test`)
  await page.getByRole('button', { name: 'Kirim tautan' }).click()
  await expectHeading(page, 'Cek email')
  await page.goto(await linkFromEmail(`${username}@example.test`, 'recovery'))
  await page.getByLabel('Kata sandi baru').fill('another-long-password')
  await expectToFit(page, testInfo, 'new-password')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expectHeading(page, 'Menunggu disetujui')

  await page.getByRole('button', { name: 'Keluar' }).click()
  await signIn(page, username, 'another-long-password')
  await expectHeading(page, 'Menunggu disetujui')
})
