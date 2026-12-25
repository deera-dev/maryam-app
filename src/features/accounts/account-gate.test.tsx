import { screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { fakeSupabase, openApp } from '../../../tests/fake-supabase'

const account = {
  username: 'rina',
  full_name: null,
  status: 'active' as const,
  needs_second_factor: false,
}
const codeApp = {
  id: 'my-factor',
  factor_type: 'totp' as const,
  status: 'verified' as const,
}

it('holds new staff back until someone approves them', async () => {
  const server = fakeSupabase({ account: { ...account, status: 'pending' } })
  server.keepSignedIn()
  const user = openApp('/')
  expect(await screen.findByRole('heading', { name: 'Menunggu disetujui' })).toBeVisible()
  expect(screen.getByText('rina')).toBeVisible()
  server.state.account.status = 'active'
  await user.click(screen.getByRole('button', { name: 'Cek lagi' }))
  expect(await screen.findByRole('heading', { name: 'Beranda' })).toBeVisible()
})

it('holds closed accounts back', async () => {
  fakeSupabase({ account: { ...account, status: 'closed' } }).keepSignedIn()
  openApp('/')
  expect(await screen.findByRole('heading', { name: 'Akun ditutup' })).toBeVisible()
  expect(screen.getByRole('button', { name: 'Keluar' })).toBeVisible()
})

it('asks an owner for a code on every sign-in', async () => {
  const server = fakeSupabase({
    account: { ...account, needs_second_factor: true },
    factors: [codeApp],
    verify: { status: 422, code: 'mfa_verification_failed' },
  })
  server.keepSignedIn()
  const user = openApp('/')
  const field = await screen.findByLabelText('Kode 6 angka')
  await user.type(field, '12')
  await user.click(screen.getByRole('button', { name: 'Lanjut' }))
  expect(await screen.findByText('Isi 6 angka dari aplikasi kode.')).toBeVisible()

  await user.type(field, '3 456')
  await user.click(screen.getByRole('button', { name: 'Lanjut' }))
  expect(await screen.findByRole('alert')).toHaveTextContent(/Kode salah/)

  server.state.verify = { status: 200, code: '' }
  await user.click(screen.getByRole('button', { name: 'Lanjut' }))
  expect(await screen.findByRole('heading', { name: 'Beranda' })).toBeVisible()
  expect(server.sent('/auth/v1/factors/my-factor/verify')[0]?.body).toMatchObject({
    code: '123456',
  })
})

it('helps an owner set up their code app, dropping a half-finished try', async () => {
  const server = fakeSupabase({
    account: { ...account, needs_second_factor: true },
    factors: [{ ...codeApp, id: 'left-over', status: 'unverified' }],
  })
  server.keepSignedIn()
  const user = openApp('/')
  await user.click(await screen.findByRole('button', { name: 'Mulai' }))
  expect(await screen.findByRole('img', { name: /dipindai/ })).toBeVisible()
  expect(screen.getByText('KEY234')).toBeVisible()
  expect(server.sent('/auth/v1/factors/left-over')[0]?.method).toBe('DELETE')
  await user.type(screen.getByLabelText('Kode 6 angka'), '123456')
  await user.click(screen.getByRole('button', { name: 'Lanjut' }))
  expect(await screen.findByRole('heading', { name: 'Beranda' })).toBeVisible()
})

it('offers a retry when the account cannot be read', async () => {
  const server = fakeSupabase()
  server.keepSignedIn()
  server.state.offline = true
  const user = openApp('/')
  expect(
    await screen.findByRole('heading', { name: /Internet putus/ }, { timeout: 8000 }),
  ).toBeVisible()
  server.state.offline = false
  await user.click(screen.getByRole('button', { name: 'Coba lagi' }))
  expect(await screen.findByRole('heading', { name: 'Beranda' })).toBeVisible()
}, 12_000)
