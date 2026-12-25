import { screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { fakeStaffScreen } from '../../../tests/fake-staff'
import { fakeSupabase, openApp } from '../../../tests/fake-supabase'

it('leads from waiting work to its screen', async () => {
  fakeStaffScreen([]).state.waiting = [{ kind: 'staff_approval', amount: 2 }]
  const user = openApp('/')
  await user.click(await screen.findByRole('link', { name: '2 staf baru minta akses' }))
  expect(await screen.findByRole('heading', { name: 'Staf' })).toBeVisible()
})

it('says so when nothing is waiting', async () => {
  fakeSupabase().keepSignedIn()
  openApp('/')
  expect(await screen.findByText('Tidak ada yang menunggu')).toBeVisible()
})

it('offers another try when waiting work cannot load', async () => {
  const server = fakeSupabase()
  server.keepSignedIn()
  const user = openApp('/account')
  await screen.findByRole('heading', { name: 'Akun' })
  server.state.offline = true
  const bar = screen.getByRole('navigation', { name: 'Menu bawah' })
  await user.click(within(bar).getByRole('link', { name: 'Beranda' }))
  const retry = await screen.findByRole(
    'button',
    { name: 'Coba lagi' },
    { timeout: 3000 },
  )
  server.state.offline = false
  await user.click(retry)
  expect(await screen.findByText('Tidak ada yang menunggu')).toBeVisible()
})
