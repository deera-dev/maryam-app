import { screen, waitFor } from '@testing-library/react'
import { expect, it } from 'vitest'
import { fakeSupabase, openApp, sampleBrand } from '../../../tests/fake-supabase'

const asked = '/rest/v1/rpc/get_key_numbers'

it('opens each key number where it comes from', async () => {
  const server = fakeSupabase({ brands: [sampleBrand({ is_owner: true, roles: [] })] })
  server.state.answers[`POST ${asked}`] = () => [
    [{ sales_today: 500_000, cash: 9_000_000, low_supplies: 2, profit_this_month: -10 }],
  ]
  server.keepSignedIn()
  openApp('/')
  expect(await screen.findByText('2 jenis')).toBeVisible()
  const linked = (name: RegExp) => screen.getByRole('link', { name }).getAttribute('href')
  expect(linked(/^Penjualan hari ini Rp.500.000$/)).toBe(
    '/reports/sales?by=document&period=today',
  )
  expect(linked(/^Laba bulan ini -Rp.10$/)).toBe('/reports/profit?by=day')
  expect(linked(/^Total kas Rp.9.000.000$/)).toBe('/reports/cash?by=account')
  expect(linked(/^Alat menipis 2 jenis$/)).toBe('/supplies?status=low%2Cused_up')
})

it('leaves the home as it was when they cannot be counted', async () => {
  const server = fakeSupabase({ brands: [sampleBrand({ is_owner: true, roles: [] })] })
  server.state.answers[`POST ${asked}`] = () => [{ code: '42501', message: 'No' }, 403]
  server.keepSignedIn()
  openApp('/')
  await screen.findByText('Penjualan hari ini')
  await waitFor(() =>
    expect(screen.queryByText('Penjualan hari ini')).not.toBeInTheDocument(),
  )
})

it('asks them for the owner only', async () => {
  const server = fakeSupabase()
  server.keepSignedIn()
  openApp('/')
  await screen.findByRole('heading', { name: 'Halo, Rina' })
  expect(server.sent(asked)).toHaveLength(0)
})
