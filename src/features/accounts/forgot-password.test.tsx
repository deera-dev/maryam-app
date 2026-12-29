import { screen, waitFor } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'
import { expect, it } from 'vitest'
import {
  fakeSupabase,
  openApp,
  passwordRequestToken as token,
} from '../../../tests/fake-supabase'

const path = '/functions/v1/forgot-password'
const secret = 'gamis-biru-2026'
const kept = () => localStorage.getItem('maryam-password-request')
const press = (name: string) => screen.findByRole('button', { name })

async function ask(user: UserEvent) {
  await user.type(await screen.findByLabelText('Nama pengguna'), 'rina')
  await user.click(await press('Minta kata sandi baru'))
}

it('gives a code, waits, then lets the person choose a new password', async () => {
  const server = fakeSupabase()
  const user = openApp('/forgot-password')
  await ask(user)
  expect(await screen.findByRole('heading', { name: 'Tunggu disetujui' })).toBeVisible()
  expect(screen.getByText('0482')).toBeVisible()
  expect(screen.getByText('Untuk akun rina')).toBeVisible()
  expect(server.sent(path)[0]?.body).toEqual({ step: 'ask', username: 'rina' })

  server.state.passwordRequest.state = 'approved'
  await user.click(await press('Cek lagi'))
  expect(
    await screen.findByRole('heading', { name: 'Buat kata sandi baru' }),
  ).toBeVisible()
  expect(screen.getByRole('main')).not.toHaveTextContent(/developer/i)
  expect(screen.getByRole('main')).toHaveTextContent(/keluar paling lama 1 jam/)
  await user.type(screen.getByLabelText('Kata sandi baru'), secret)
  await user.click(await press('Simpan'))

  expect(await screen.findByRole('heading', { name: /^Halo/ })).toBeVisible()
  expect(server.sent(path).at(-1)?.body).toEqual({
    step: 'finish',
    token,
    password: secret,
  })
  expect(server.sent('/functions/v1/sign-in')[0]?.body).toEqual({
    username: 'rina',
    password: secret,
  })
  expect(kept()).toBeNull()
  expect(JSON.stringify({ ...localStorage, ...sessionStorage })).not.toContain(secret)
})

it('still knows the request after the page was closed', async () => {
  const server = fakeSupabase()
  localStorage.setItem(
    'maryam-password-request',
    JSON.stringify({ username: 'rina', token, code: '0482' }),
  )
  const user = openApp('/forgot-password')
  expect(await screen.findByText('0482')).toBeVisible()
  await waitFor(() =>
    expect(server.sent(path)[0]?.body).toEqual({ step: 'check', token }),
  )
  await user.click(await press('Pakai nama pengguna lain'))
  expect(await screen.findByLabelText('Nama pengguna')).toHaveValue('')
  expect(kept()).toBeNull()
})

it('starts over when what the phone kept cannot be read', async () => {
  fakeSupabase()
  localStorage.setItem('maryam-password-request', '{broken')
  openApp('/forgot-password')
  expect(await screen.findByLabelText('Nama pengguna')).toBeVisible()
})

it.each([
  ['rejected', 'Permintaan ditolak'],
  ['expired', 'Permintaan sudah tidak berlaku'],
  ['used', 'Permintaan sudah tidak berlaku'],
])('says so when a request is %s, and offers another', async (state, title) => {
  fakeSupabase({ passwordRequest: { status: 200, error: '', state } })
  const user = openApp('/forgot-password')
  await ask(user)
  expect(await screen.findByRole('heading', { name: title })).toBeVisible()
  await user.click(await press('Minta lagi'))
  expect(await screen.findByLabelText('Nama pengguna')).toBeVisible()
})

it('explains a refusal and keeps what was typed', async () => {
  const server = fakeSupabase({
    passwordRequest: { status: 429, error: 'too_many_password_requests', state: '' },
  })
  const user = openApp('/forgot-password')
  await user.click(await press('Minta kata sandi baru'))
  expect(await screen.findByText('Isi dulu bagian ini.')).toBeVisible()
  expect(server.requests).toEqual([])
  await ask(user)
  expect(await screen.findByRole('alert')).toHaveTextContent('Terlalu sering minta')
  expect(screen.getByLabelText('Nama pengguna')).toHaveValue('rina')
})

it('asks for another password when it is weak, and for a new request when it is too late', async () => {
  const server = fakeSupabase({
    passwordRequest: { status: 200, error: '', state: 'approved' },
  })
  const user = openApp('/forgot-password')
  await ask(user)
  await user.type(await screen.findByLabelText('Kata sandi baru'), 'pendek')
  await user.click(await press('Simpan'))
  await waitFor(() => expect(screen.getByLabelText('Kata sandi baru')).toBeInvalid())

  await user.clear(screen.getByLabelText('Kata sandi baru'))
  await user.type(screen.getByLabelText('Kata sandi baru'), 'rina1234')
  await user.click(await press('Simpan'))
  expect(await screen.findByText(/mudah ditebak/)).toBeVisible()
  expect(server.sent(path).at(-1)?.body).not.toHaveProperty('password')

  Object.assign(server.state.passwordRequest, { status: 400, error: 'weak_password' })
  await user.type(screen.getByLabelText('Kata sandi baru'), ' kopi hujan')
  await user.click(await press('Simpan'))
  expect(await screen.findByRole('alert')).toHaveTextContent('mudah ditebak')

  Object.assign(server.state.passwordRequest, {
    status: 410,
    error: 'password_request_ended',
  })
  await user.click(await press('Simpan'))
  await user.click(await press('Minta lagi'))
  expect(await screen.findByLabelText('Nama pengguna')).toBeVisible()
})

it('goes to the sign-in page when signing in right away does not work', async () => {
  fakeSupabase({
    passwordRequest: { status: 200, error: '', state: 'approved' },
    signIn: { status: 500, error: 'unavailable' },
  })
  const user = openApp('/forgot-password')
  await ask(user)
  await user.type(await screen.findByLabelText('Kata sandi baru'), secret)
  await user.click(await press('Simpan'))
  expect(await screen.findByRole('heading', { name: 'Masuk' })).toBeVisible()
  expect(screen.getByText('Kata sandi diganti')).toBeVisible()
})

it('is not for someone who is signed in', async () => {
  fakeSupabase().keepSignedIn()
  openApp('/forgot-password')
  expect(await screen.findByRole('heading', { name: /^Halo/ })).toBeVisible()
})
