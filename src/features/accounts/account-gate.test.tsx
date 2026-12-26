import { screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { fakeSupabase, openApp } from '../../../tests/fake-supabase'

const account = {
  id: 'me',
  username: 'rina',
  full_name: null,
  status: 'active' as const,
  must_change_password: false,
}

it('holds new staff back until someone approves them', async () => {
  const server = fakeSupabase({ account: { ...account, status: 'pending' } })
  server.keepSignedIn()
  const user = openApp('/')
  expect(await screen.findByRole('heading', { name: 'Menunggu disetujui' })).toBeVisible()
  expect(screen.getByText('rina')).toBeVisible()
  server.state.account.status = 'active'
  await user.click(screen.getByRole('button', { name: 'Cek lagi' }))
  expect(await screen.findByRole('heading', { name: /^Halo/ })).toBeVisible()
})

it('holds closed accounts back', async () => {
  fakeSupabase({ account: { ...account, status: 'closed' } }).keepSignedIn()
  openApp('/')
  expect(await screen.findByRole('heading', { name: 'Akun ditutup' })).toBeVisible()
  expect(screen.getByRole('button', { name: 'Keluar' })).toBeVisible()
})

it('opens nothing until the first password is changed', async () => {
  const server = fakeSupabase({ account: { ...account, must_change_password: true } })
  server.keepSignedIn()
  const user = openApp('/account')
  expect(
    await screen.findByRole('heading', { name: 'Ganti kata sandi dulu' }),
  ).toBeVisible()
  expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  expect(server.sent('/rest/v1/rpc/my_brands')).toEqual([])

  await user.type(screen.getByLabelText('Kata sandi sekarang'), 'dari-owner-2026')
  await user.type(screen.getByLabelText('Kata sandi baru'), 'gamis-biru-2026')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByRole('heading', { name: 'Akun' })).toBeVisible()
})

it('offers a retry when the account cannot be read', async () => {
  const server = fakeSupabase()
  server.keepSignedIn()
  server.state.offline = true
  const user = openApp('/')
  expect(
    await screen.findByRole('heading', { name: /Internet putus/ }, { timeout: 8000 }),
  ).toBeVisible()
  expect(screen.getByRole('button', { name: 'Keluar' })).toBeVisible()
  server.state.offline = false
  await user.click(screen.getByRole('button', { name: 'Coba lagi' }))
  expect(await screen.findByRole('heading', { name: /^Halo/ })).toBeVisible()
}, 12_000)
