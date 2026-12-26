import { screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { fakeMasters, namesShown } from '../../../tests/fake-masters'
import { openApp } from '../../../tests/fake-supabase'
import { showCards } from '../../../tests/show-cards'

beforeEach(showCards)

const drawer = (balance: number | null = null) => ({
  id: 'drawer',
  name: 'Laci depan',
  kind: 'cash_drawer',
  location_id: 'store',
  location_name: 'Toko 1',
  balance,
  archived_at: null as string | null,
})

function open(path: string, balance: number | null = null) {
  const server = fakeMasters('cash_accounts', [drawer(balance)])
  server.state.answers['GET /rest/v1/locations'] = () => [
    [{ id: 'store', name: 'Toko 1' }],
  ]
  return { server, user: openApp(path) }
}

it('is reached from the settings and shows no balance to an admin', async () => {
  const { user } = open('/settings')
  await user.click(await screen.findByRole('link', { name: 'Akun kas' }))
  expect(await namesShown('Akun kas')).toEqual(['Laci depanLaci kasir · Toko 1'])
})

it('shows the balance to who may see it', async () => {
  open('/settings/cash-accounts', -25_000)
  expect(await namesShown('Akun kas')).toEqual([
    'Laci depanLaci kasir · Toko 1 · Saldo -Rp 25.000',
  ])
})

it('adds a bank account, which has no store', async () => {
  const { server, user } = open('/settings/cash-accounts/new')
  await user.type(await screen.findByLabelText('Nama akun'), 'Rekening utama')
  expect(screen.getByLabelText('Toko')).toBeVisible()
  await user.selectOptions(screen.getByLabelText('Jenis'), 'Rekening bank')
  expect(screen.queryByLabelText('Toko')).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Tersimpan')).toBeVisible()
  const saved = server.lastBody('save_cash_account')
  expect(saved).toMatchObject({ name: 'Rekening utama', kind: 'bank_account' })
  expect(saved).not.toHaveProperty('location_id')
})

it('moves a drawer to a store, and archives it', async () => {
  const { server, user } = open('/settings/cash-accounts/drawer')
  await waitFor(() => expect(screen.getByLabelText('Toko')).toHaveValue('store'))
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('save_cash_account')).toMatchObject({ location_id: 'store' }),
  )
  await user.click(await screen.findByRole('button', { name: 'Arsipkan' }))
  await waitFor(() =>
    expect(server.lastBody('set_cash_account_archived')).toEqual({
      cash_account_id: 'drawer',
      archived: true,
    }),
  )
})
