import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { openDeliveries } from '../../../tests/fake-deliveries'
import { openOrders } from '../../../tests/fake-orders'
import { fakeStaffScreen } from '../../../tests/fake-staff'
import { fakeSupabase, openApp } from '../../../tests/fake-supabase'
import { showCards } from '../../../tests/show-cards'

beforeEach(showCards)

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

it('shows only what waits, until the filter is cleared', async () => {
  const { server, user } = openDeliveries('/', 'cashier')
  server.state.waiting = [{ kind: 'incoming_delivery', amount: 1 }]
  await user.click(await screen.findByRole('link', { name: '1 kiriman belum diterima' }))
  await screen.findByRole('list', { name: 'Surat jalan' })
  expect(server.lastBody('list_delivery_notes')).toMatchObject({
    only_statuses: ['sent'],
  })
  await user.click(screen.getByRole('button', { name: 'Hapus filter Dikirim' }))
  await waitFor(() =>
    expect(server.lastBody('list_delivery_notes')).toMatchObject({ only_statuses: [] }),
  )
  expect(user.history.location.search).toBe('')
})

it('clears the search and what waits together when nothing matches', async () => {
  const { server, user } = openDeliveries('/deliveries?q=zzz&status=sent', 'cashier')
  server.state.answers['POST /rest/v1/rpc/list_delivery_notes'] = () => [[]]
  const nothing = await screen.findByText('Tidak ada yang cocok')
  const clear = within(nothing.parentElement as HTMLElement).getByRole('button')
  await user.click(clear)
  await waitFor(() => expect(user.history.location.search).toBe(''))
  expect(await screen.findByText('Belum ada surat jalan.')).toBeVisible()
})

it('shows both new and packed orders as waiting', async () => {
  const { server, user } = openOrders('/', 'distribution')
  server.state.waiting = [{ kind: 'unsent_order', amount: 2 }]
  await user.click(await screen.findByRole('link', { name: '2 pesanan belum dikirim' }))
  await screen.findByRole('list', { name: 'Pesanan' })
  expect(server.lastBody('list_sales_orders')).toMatchObject({
    only_statuses: ['new', 'packed'],
  })
})

it('leaves out work that this version does not know yet', async () => {
  const { state, keepSignedIn } = fakeSupabase()
  keepSignedIn()
  state.waiting = [{ kind: 'from_the_future' as never, amount: 2 }]
  openApp('/')
  expect(await screen.findByText('Tidak ada yang menunggu')).toBeVisible()
})
