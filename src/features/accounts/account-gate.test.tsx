import { screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { fakeSupabase, openApp } from '../../../tests/fake-supabase'

const account = {
  username: 'rina',
  full_name: null,
  status: 'active' as const,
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
  expect(await screen.findByRole('heading', { name: 'Beranda' })).toBeVisible()
}, 12_000)
