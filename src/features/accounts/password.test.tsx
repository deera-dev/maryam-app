import { screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { fakeSupabase, openApp } from '../../../tests/fake-supabase'

it('sends a link to change a forgotten password', async () => {
  const server = fakeSupabase()
  const user = openApp('/sign-in')
  await user.click(await screen.findByRole('link', { name: 'Lupa kata sandi' }))
  await user.type(await screen.findByLabelText('Email'), 'rina@example.test')
  await user.click(screen.getByRole('button', { name: 'Kirim tautan' }))
  expect(await screen.findByRole('heading', { name: 'Cek email' })).toBeVisible()
  expect(screen.getByText(/Kalau emailnya terdaftar/)).toBeVisible()
  expect(server.sent('/auth/v1/recover')[0]?.body).toMatchObject({
    email: 'rina@example.test',
  })
})

it('saves the new password', async () => {
  const server = fakeSupabase({ openedFromEmailMinutesAgo: 1 })
  server.keepSignedIn()
  const user = openApp('/new-password')
  await user.type(await screen.findByLabelText('Kata sandi baru'), 'a-new-password')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByRole('heading', { name: 'Beranda' })).toBeVisible()
  const changes = server.sent('/auth/v1/user').filter(({ method }) => method === 'PUT')
  expect(changes[0]?.body).toMatchObject({ password: 'a-new-password' })
})

it('asks for the code first when the account has a code app', async () => {
  const server = fakeSupabase({
    openedFromEmailMinutesAgo: 1,
    factors: [{ id: 'my-factor', factor_type: 'totp', status: 'verified' }],
  })
  server.keepSignedIn()
  const user = openApp('/new-password')
  await user.type(await screen.findByLabelText('Kode 6 angka'), '123456')
  await user.click(screen.getByRole('button', { name: 'Lanjut' }))
  expect(await screen.findByLabelText('Kata sandi baru')).toBeVisible()
})

it('needs a link from the email', async () => {
  fakeSupabase()
  openApp('/new-password')
  expect(await screen.findByRole('heading', { name: 'Masuk' })).toBeVisible()
})

it.each([null, 90])(
  'refuses a session that did not just come from an email link: %s',
  async (openedFromEmailMinutesAgo) => {
    fakeSupabase({ openedFromEmailMinutesAgo }).keepSignedIn()
    openApp('/new-password')
    expect(await screen.findByRole('heading', { name: 'Beranda' })).toBeVisible()
  },
)
