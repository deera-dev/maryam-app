import { randomUUID } from 'node:crypto'
import { expect, type Page, type TestInfo } from '@playwright/test'
import { runSql } from '../run-sql'

export const password = 'a-long-enough-password'

export function newUsername() {
  return `e${randomUUID().replaceAll('-', '').slice(0, 12)}`
}

export async function expectToFit(page: Page, testInfo: TestInfo, name: string) {
  const width = await page.evaluate(() => ({
    content: document.documentElement.scrollWidth,
    viewport: window.innerWidth,
  }))
  expect(width.content).toBeLessThanOrEqual(width.viewport)
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme })
    const path = testInfo.outputPath(`${name}-${colorScheme}.png`)
    await page.screenshot({ path, fullPage: true })
  }
  await page.emulateMedia({ colorScheme: null })
}

export async function expectHeading(page: Page, name: string) {
  await expect(page.getByRole('heading', { name })).toBeVisible()
}

export async function signUp(page: Page, username: string) {
  runSql('delete from private.sign_up_attempts')
  await page.goto('/sign-up')
  await page.getByLabel('Nama pengguna').fill(username)
  await page.getByLabel('Kata sandi', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Daftar' }).click()
  await expectHeading(page, 'Menunggu disetujui')
}

export async function signIn(page: Page, username: string, secret = password) {
  await page.goto('/sign-in')
  await page.getByLabel('Nama pengguna').fill(username)
  await page.getByLabel('Kata sandi', { exact: true }).fill(secret)
  await page.getByRole('button', { name: 'Masuk' }).click()
}

export function approve(username: string, role = 'cashier') {
  if (role === 'owner' || role === 'developer') {
    return runSql(`select private.make_${role}('${username}')`)
  }
  runSql(`
    update public.staff set status = 'active' where username = '${username}';
    insert into public.staff_brand_roles (company_id, staff_id, brand_id, role)
    select staff.company_id, staff.id, brands.id, '${role}' from public.staff, public.brands
    where staff.username = '${username}' and brands.subdomain = 'contoh-satu'
  `)
}

export async function openAccount(page: Page) {
  await page.getByRole('link', { name: 'Akun', exact: true }).click()
}

export async function signOut(page: Page) {
  const leave = page.getByRole('button', { name: 'Keluar' })
  if (await leave.isHidden()) await openAccount(page)
  await leave.click()
  await expectHeading(page, 'Masuk')
}

export async function signInAsStaff(page: Page, role?: string) {
  const username = newUsername()
  await signUp(page, username)
  approve(username, role)
  await page.getByRole('button', { name: 'Cek lagi' }).click()
  await expectHeading(page, 'Halo')
}
