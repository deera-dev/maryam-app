import { fireEvent, screen, waitFor } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { fakeSupabase, openApp } from '../../../tests/fake-supabase'
import { markActive } from './idle'
import { hasBrokenLink } from './link-problem'

async function fillSignIn(user: UserEvent) {
  await user.type(await screen.findByLabelText('Nama pengguna'), 'rina')
  await user.type(screen.getByLabelText('Kata sandi'), 'a-long-password')
  await user.click(screen.getByRole('button', { name: 'Masuk' }))
}

it('leads someone who is not signed in to the sign-in page, then home', async () => {
  const server = fakeSupabase()
  const user = openApp('/')
  await fillSignIn(user)
  expect(await screen.findByRole('heading', { name: 'Beranda' })).toBeVisible()
  expect(server.sent('/functions/v1/sign-in')[0]?.body).toEqual({
    username: 'rina',
    password: 'a-long-password',
  })
})

it('tells the database which device and app version is used', async () => {
  const server = fakeSupabase()
  server.keepSignedIn()
  openApp('/')
  await screen.findByRole('heading', { name: 'Beranda' })
  const [request] = server.sent('/rest/v1/rpc/my_account')
  expect(request?.headers.get('x-device')).toMatch(/, /)
  expect(request?.headers.get('x-app-version')).toMatch(/^\d+\.\d+\.\d+$/)
  const authHeaders = server.requests.filter(({ path }) => path.startsWith('/auth'))
  for (const { headers } of authHeaders) expect(headers.has('x-device')).toBe(false)
})

it.each([
  [401, 'invalid_credentials', 'Nama pengguna atau kata sandi salah.'],
  [403, 'email_not_confirmed', /Email belum dikonfirmasi/],
  [429, 'too_many_attempts', /Tunggu 15 menit/],
  [500, 'unavailable', 'Ada yang tidak beres. Coba lagi.'],
])('explains a refused sign-in in plain words: %i', async (status, error, text) => {
  fakeSupabase({ signIn: { status, error } })
  const user = openApp('/sign-in')
  await fillSignIn(user)
  expect(await screen.findByRole('alert')).toHaveTextContent(text)
  expect(screen.getByLabelText('Nama pengguna')).toHaveValue('rina')
})

it('says when the internet is down and keeps what was typed', async () => {
  fakeSupabase({ offline: true })
  const user = openApp('/sign-in')
  await fillSignIn(user)
  expect(await screen.findByRole('alert')).toHaveTextContent(/Internet putus/)
  expect(screen.getByLabelText('Nama pengguna')).toHaveValue('rina')
})

it('asks for both fields before sending anything', async () => {
  const server = fakeSupabase()
  const user = openApp('/sign-in')
  await user.click(await screen.findByRole('button', { name: 'Masuk' }))
  expect(await screen.findAllByText('Isi dulu bagian ini.')).toHaveLength(2)
  expect(server.requests).toEqual([])
})

it('can show the password while typing', async () => {
  fakeSupabase()
  const user = openApp('/sign-in')
  const password = await screen.findByLabelText('Kata sandi')
  expect(password).toHaveAttribute('type', 'password')
  await user.click(screen.getByRole('button', { name: 'Lihat kata sandi' }))
  expect(password).toHaveAttribute('type', 'text')
})

it('signs out', async () => {
  fakeSupabase().keepSignedIn()
  const user = openApp('/')
  await screen.findByRole('heading', { name: 'Beranda' })
  await user.click(screen.getByRole('link', { name: 'Akun' }))
  await user.click(await screen.findByRole('button', { name: 'Keluar' }))
  expect(await screen.findByRole('heading', { name: 'Masuk' })).toBeVisible()
  expect(screen.queryByText(/Sudah lama tidak dipakai/)).not.toBeInTheDocument()
})

it('signs out someone who left the app open for too long', async () => {
  const server = fakeSupabase({ idleMinutes: 30 })
  server.keepSignedIn()
  markActive(Date.now() - 31 * 60_000)
  openApp('/')
  expect(await screen.findByRole('heading', { name: 'Masuk' })).toBeVisible()
  expect(screen.getByText('Sudah lama tidak dipakai. Masuk lagi.')).toBeVisible()
  await waitFor(() => expect(localStorage.getItem('maryam-last-active')).toBeNull())
})

it('signs out an idle account even while the internet is down', async () => {
  const server = fakeSupabase({ idleMinutes: 30 })
  server.keepSignedIn()
  openApp('/')
  await screen.findByRole('heading', { name: 'Beranda' })
  server.state.offline = true
  markActive(Date.now() - 31 * 60_000)
  fireEvent(document, new Event('visibilitychange'))
  expect(await screen.findByText('Sudah lama tidak dipakai. Masuk lagi.')).toBeVisible()
  expect(localStorage.getItem('sb-supabase-auth-token')).toBeNull()
})

it('keeps someone signed in who was active a moment ago', async () => {
  fakeSupabase({ idleMinutes: 30 }).keepSignedIn()
  markActive(Date.now() - 29 * 60_000)
  openApp('/')
  expect(await screen.findByRole('heading', { name: 'Beranda' })).toBeVisible()
})

it('recognises an email link that no longer works', () => {
  expect(hasBrokenLink('#error=access_denied&error_code=otp_expired')).toBe(true)
  expect(hasBrokenLink('')).toBe(false)
})
