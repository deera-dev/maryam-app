import { execFileSync } from 'node:child_process'
import { createHmac, randomUUID } from 'node:crypto'
import { expect, type Page, type TestInfo } from '@playwright/test'

export const password = 'a-long-enough-password'

export function newUsername() {
  return `e${randomUUID().replaceAll('-', '').slice(0, 12)}`
}

export function runSql(statement: string) {
  execFileSync('docker', [
    ...['exec', 'supabase_db_maryam-app', 'psql', '-U', 'postgres'],
    ...['-v', 'ON_ERROR_STOP=1', '-qc', statement],
  ])
}

export async function linkFromEmail(address: string, kind: 'signup' | 'recovery') {
  const mailbox = process.env.LOCAL_MAILPIT_URL
  let link = ''
  await expect(async () => {
    const query = encodeURIComponent(`to:${address}`)
    const found = await fetch(`${mailbox}/api/v1/search?query=${query}`)
    const { messages } = await found.json()
    const mail = await fetch(`${mailbox}/api/v1/message/${messages[0].ID}`)
    const { Text } = await mail.json()
    link = Text.match(/https?:\/\/\S+\/verify\?[^\s)]+/)[0]
    expect(link).toContain(`type=${kind}`)
  }).toPass({ timeout: 15_000 })
  return link
}

export function codeFromKey(key: string, now = Date.now()) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
  const bits = [...key]
    .map((c) => alphabet.indexOf(c).toString(2).padStart(5, '0'))
    .join('')
  const bytes = bits.match(/.{8}/g)?.map((byte) => Number.parseInt(byte, 2)) ?? []
  const counter = Buffer.alloc(8)
  counter.writeBigUInt64BE(BigInt(Math.floor(now / 30_000)))
  const digest = createHmac('sha1', Buffer.from(bytes)).update(counter).digest()
  const offset = (digest.at(-1) ?? 0) & 15
  const number = (digest.readUInt32BE(offset) & 0x7fffffff) % 1_000_000
  return String(number).padStart(6, '0')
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
  await page.goto('/sign-up')
  await page.getByLabel('Email').fill(`${username}@example.test`)
  await page.getByLabel('Nama pengguna').fill(username)
  await page.getByLabel('Kata sandi', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Daftar' }).click()
  await expectHeading(page, 'Cek email')
}

export async function signIn(page: Page, username: string, secret = password) {
  await page.goto('/sign-in')
  await page.getByLabel('Nama pengguna').fill(username)
  await page.getByLabel('Kata sandi', { exact: true }).fill(secret)
  await page.getByRole('button', { name: 'Masuk' }).click()
}

export async function signOut(page: Page) {
  await page.getByRole('link', { name: 'Akun' }).click()
  await page.getByRole('button', { name: 'Keluar' }).click()
  await expectHeading(page, 'Masuk')
}

export async function signInAsStaff(page: Page) {
  const username = newUsername()
  await signUp(page, username)
  await page.goto(await linkFromEmail(`${username}@example.test`, 'signup'))
  await expectHeading(page, 'Menunggu disetujui')
  runSql(`update public.staff set status = 'active' where username = '${username}'`)
  await page.getByRole('button', { name: 'Cek lagi' }).click()
  await expectHeading(page, 'Beranda')
}
