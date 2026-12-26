import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { namesShown } from '../../../../tests/fake-masters'
import { openOrders } from '../../../../tests/fake-orders'
import { showCards } from '../../../../tests/show-cards'
import { tableShown } from '../../../../tests/table-shown'

beforeEach(showCards)

it('lists returns, as rows and as a table', async () => {
  const { server, user } = openOrders('/orders/returns', 'finance')
  const [first, second] = await namesShown('Retur pesanan')
  expect(first).toMatch(
    /Bu DewiRP-2612-0001 · dari PS-2612-0001 · 1 pcs · Rp.91\.667 · .* · Sobek/,
  )
  expect(second).toContain('Dibatalkan')
  await user.click(screen.getByRole('button', { name: 'Filter' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Filter' }))
  await user.click(sheet.getByRole('checkbox', { name: 'Online' }))
  await user.click(sheet.getByRole('checkbox', { name: 'Gudang barang jadi' }))
  await user.click(sheet.getByRole('button', { name: 'Tampilkan' }))
  await waitFor(() =>
    expect(server.lastBody('list_order_returns')).toMatchObject({
      only_kinds: ['online'],
      only_location_ids: ['warehouse'],
    }),
  )
  await user.click(screen.getByRole('button', { name: 'Tabel' }))
  expect((await tableShown('Retur pesanan')).headings).toContain('Tagihan berkurang (Rp)')
})

it('shows what came back, and voids it', async () => {
  const { server, user } = openOrders('/orders/returns/return')
  expect(await screen.findByRole('heading', { name: 'RP-2612-0001' })).toBeVisible()
  const { headings, rows } = await tableShown('Barang')
  expect(headings).toEqual(expect.arrayContaining(['Warna', 'Ukuran']))
  expect(rows[0]?.cells).toEqual(expect.arrayContaining(['1 · Hitam (1)', 'Midi']))
  expect(screen.getByText(/^Rp.91\.667 dari Laci depan$/)).toBeVisible()
  expect(screen.getByRole('link', { name: 'Buka PS-2612-0001' })).toHaveAttribute(
    'href',
    '/orders/order',
  )
  await user.click(screen.getByRole('button', { name: 'Batalkan retur' }))
  const dialog = within(await screen.findByRole('dialog'))
  await user.type(dialog.getByRole('textbox'), 'Salah hitung')
  await user.click(dialog.getByRole('button', { name: /^Batalkan/ }))
  await waitFor(() =>
    expect(server.lastBody('void_order_return')).toEqual({
      order_return_id: 'return',
      reason: 'Salah hitung',
    }),
  )
  expect(await screen.findByText(/Dibatalkan Rina/)).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Batalkan retur' })).toBeNull()
})
